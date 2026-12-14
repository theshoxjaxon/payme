import { Test } from '@nestjs/testing';
import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('Incomes monitoring (e2e)', () => {
  let app: INestApplication<App>;

  const signUp = async (email: string) => {
    const res = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ name: 'Test User', email, password: 'secret123' })
      .expect(201);
    return `Bearer ${res.body.accessToken}`;
  };

  beforeEach(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PasswordHasher)
      .useValue(new PasswordHasher({ logN: 10 }))
      .compile();
    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it("kirim qo'shish, ro'yxat, statistika, o'chirish", async () => {
    const auth = await signUp('user@example.com');
    const http = () => request(app.getHttpServer());

    const created = await http()
      .post('/incomes')
      .set('Authorization', auth)
      .send({
        amount: 500_000,
        source: 'Oylik',
        receivedAt: '2026-12-01T09:00:00Z',
      })
      .expect(201);
    expect(created.body).toMatchObject({
      amount: 500_000,
      source: 'Oylik',
      note: null,
    });
    await http()
      .post('/incomes')
      .set('Authorization', auth)
      .send({
        amount: 100_000,
        source: 'Click',
        note: 'qaytarildi',
        receivedAt: '2026-12-14T20:00:00Z',
      })
      .expect(201);

    const list = await http()
      .get('/incomes?to=2026-12-14')
      .set('Authorization', auth)
      .expect(200);
    expect(list.body.total).toBe(2);
    expect(list.body.items[0].source).toBe('Click');

    const stats = await http()
      .get('/incomes/stats?from=2026-12-01&to=2026-12-31&groupBy=month')
      .set('Authorization', auth)
      .expect(200);
    expect(stats.body).toMatchObject({
      total: 600_000,
      count: 2,
      average: 300_000,
      max: 500_000,
      byPeriod: [{ key: '2026-12', total: 600_000, count: 2 }],
    });

    await http()
      .delete(`/incomes/${created.body.id}`)
      .set('Authorization', auth)
      .expect(204);
    await http()
      .get(`/incomes/${created.body.id}`)
      .set('Authorization', auth)
      .expect(404);
  });

  it("boshqa foydalanuvchining kirimi ko'rinmaydi", async () => {
    const a = await signUp('a@example.com');
    const b = await signUp('b@example.com');
    const created = await request(app.getHttpServer())
      .post('/incomes')
      .set('Authorization', a)
      .send({ amount: 1000, source: 'Oylik' })
      .expect(201);

    await request(app.getHttpServer())
      .get(`/incomes/${created.body.id}`)
      .set('Authorization', b)
      .expect(404);
    const stats = await request(app.getHttpServer())
      .get('/incomes/stats')
      .set('Authorization', b)
      .expect(200);
    expect(stats.body.total).toBe(0);
  });

  it("yaroqsiz ma'lumot 400, tokensiz 401", async () => {
    const auth = await signUp('c@example.com');
    const http = () => request(app.getHttpServer());

    await http().get('/incomes').expect(401);
    await http().post('/incomes').send({ amount: 1, source: 'A' }).expect(401);

    for (const body of [
      { amount: -5, source: 'A' },
      { amount: 10.5, source: 'A' },
      { amount: 10, source: '' },
      { source: 'A' },
    ]) {
      await http()
        .post('/incomes')
        .set('Authorization', auth)
        .send(body)
        .expect(400);
    }
    await http()
      .get('/incomes/stats?groupBy=year')
      .set('Authorization', auth)
      .expect(400);
    await http()
      .get('/incomes?from=2026-12-10&to=2026-12-01')
      .set('Authorization', auth)
      .expect(400);
    await http()
      .get('/incomes/not-a-uuid')
      .set('Authorization', auth)
      .expect(400);
  });
});
