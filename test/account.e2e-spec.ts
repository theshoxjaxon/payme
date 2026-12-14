import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AccountModule } from './../src/account/account.module.js';

describe('AccountController (e2e)', () => {
  let app: INestApplication<App>;

  const newAccount = {
    fullName: 'Muslima Karimova',
    email: 'Muslima@Example.com',
    phone: '+998 90 123 45 67',
    location: { region: 'Toshkent', city: 'Tashkent' },
  };

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AccountModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('creates an account and returns the personal cabinet data', async () => {
    const created = await request(app.getHttpServer())
      .post('/accounts')
      .send(newAccount)
      .expect(201);

    expect(created.body).toMatchObject({
      fullName: 'Muslima Karimova',
      email: 'muslima@example.com',
      phone: '+998901234567',
      balance: { amount: 0, amountInTiyin: 0, currency: 'UZS' },
      location: { country: 'Uzbekistan', region: 'Toshkent', city: 'Tashkent' },
      settings: { language: 'uz', theme: 'system', hideBalance: false },
    });
    expect(created.body.accountNumber).toMatch(/^\d{20}$/);

    const id = created.body.id as string;
    await request(app.getHttpServer())
      .get(`/accounts/${id}`)
      .expect(200)
      .expect((res) => expect(res.body.id).toBe(id));
    await request(app.getHttpServer())
      .get(`/accounts/${id}/balance`)
      .expect(200)
      .expect((res) => expect(res.body.amount).toBe(0));
  });

  it('updates profile, location and settings', async () => {
    const { body } = await request(app.getHttpServer())
      .post('/accounts')
      .send(newAccount);
    const id = body.id as string;

    await request(app.getHttpServer())
      .patch(`/accounts/${id}/profile`)
      .send({ email: 'new@example.com' })
      .expect(200)
      .expect((res) => expect(res.body.email).toBe('new@example.com'));

    await request(app.getHttpServer())
      .patch(`/accounts/${id}/location`)
      .send({ address: 'Amir Temur 1' })
      .expect(200)
      .expect((res) =>
        expect(res.body).toMatchObject({
          city: 'Tashkent',
          address: 'Amir Temur 1',
        }),
      );

    await request(app.getHttpServer())
      .patch(`/accounts/${id}/settings`)
      .send({
        language: 'ru',
        hideBalance: true,
        notifications: { push: false },
      })
      .expect(200)
      .expect((res) =>
        expect(res.body).toEqual({
          language: 'ru',
          theme: 'system',
          hideBalance: true,
          notifications: { sms: true, email: true, push: false },
        }),
      );
  });

  it('rejects invalid input', async () => {
    await request(app.getHttpServer())
      .post('/accounts')
      .send({ ...newAccount, email: 'not-an-email' })
      .expect(400);
    await request(app.getHttpServer())
      .post('/accounts')
      .send({ ...newAccount, balance: 1_000_000 })
      .expect(400);

    const { body } = await request(app.getHttpServer())
      .post('/accounts')
      .send(newAccount);
    await request(app.getHttpServer())
      .patch(`/accounts/${body.id}/settings`)
      .send({ language: 'de' })
      .expect(400);
    await request(app.getHttpServer())
      .patch(`/accounts/${body.id}/profile`)
      .send({})
      .expect(400);
  });

  it('returns 404 for an unknown account and 400 for a bad id', async () => {
    await request(app.getHttpServer())
      .get('/accounts/3f1c2b9e-1d2a-4c3b-9e8f-0a1b2c3d4e5f')
      .expect(404);
    await request(app.getHttpServer()).get('/accounts/123').expect(400);
  });

  it('closes an account', async () => {
    const { body } = await request(app.getHttpServer())
      .post('/accounts')
      .send(newAccount);

    await request(app.getHttpServer())
      .delete(`/accounts/${body.id}`)
      .expect(204);
    await request(app.getHttpServer()).get(`/accounts/${body.id}`).expect(404);
  });
});
