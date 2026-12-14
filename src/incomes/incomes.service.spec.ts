import { NotFoundException } from '@nestjs/common';
import { IncomesRepository } from './incomes.repository.js';
import { IncomesService } from './incomes.service.js';

describe('IncomesService', () => {
  let service: IncomesService;
  const add = (userId: string, amount: number, source: string, at: string) =>
    service.create(userId, { amount, source, receivedAt: new Date(at) });

  beforeEach(() => {
    service = new IncomesService(new IncomesRepository());
  });

  it("statistika: jami, o'rtacha, max, manba va kun kesimida", () => {
    add('u1', 100_000, 'Oylik', '2026-12-01T09:00:00Z');
    add('u1', 50_000, 'Click', '2026-12-01T18:00:00Z');
    add('u1', 30_000, 'oylik', '2026-12-03T10:00:00Z');
    add('u2', 999_999, 'Oylik', '2026-12-01T10:00:00Z'); // boshqa foydalanuvchi

    const s = service.stats('u1', { groupBy: 'day' });
    expect(s).toMatchObject({
      total: 180_000,
      count: 3,
      average: 60_000,
      max: 100_000,
    });
    expect(s.bySource).toEqual([
      { key: 'Oylik', total: 100_000, count: 1 },
      { key: 'Click', total: 50_000, count: 1 },
      { key: 'oylik', total: 30_000, count: 1 },
    ]);
    expect(s.byPeriod).toEqual([
      { key: '2026-12-01', total: 150_000, count: 2 },
      { key: '2026-12-03', total: 30_000, count: 1 },
    ]);
  });

  it("from/to oralig'i va oy bo'yicha guruhlash", () => {
    add('u1', 10, 'A', '2026-10-15T00:00:00Z');
    add('u1', 20, 'A', '2026-11-15T00:00:00Z');
    add('u1', 30, 'A', '2026-11-20T00:00:00Z');
    add('u1', 40, 'A', '2026-12-15T00:00:00Z');

    const s = service.stats('u1', {
      groupBy: 'month',
      from: new Date('2026-11-01T00:00:00Z'),
      to: new Date('2026-11-30T23:59:59Z'),
    });
    expect(s.total).toBe(50);
    expect(s.byPeriod).toEqual([{ key: '2026-11', total: 50, count: 2 }]);
  });

  it("bo'sh davr uchun nollar", () => {
    expect(service.stats('u1', { groupBy: 'day' })).toMatchObject({
      total: 0,
      count: 0,
      average: 0,
      max: 0,
      bySource: [],
      byPeriod: [],
    });
  });

  it("ro'yxat: yangisi birinchi, manba bo'yicha filtr, sahifalash", () => {
    add('u1', 1, 'Click', '2026-12-01T00:00:00Z');
    add('u1', 2, 'Oylik', '2026-12-02T00:00:00Z');
    add('u1', 3, 'click', '2026-12-03T00:00:00Z');

    const page = service.list('u1', { limit: 1, offset: 1, source: 'CLICK' });
    expect(page.total).toBe(2);
    expect(page.items.map((i) => i.amount)).toEqual([1]);
  });

  it("boshqa foydalanuvchining kirimini ko'ra ham, o'chira ham olmaydi", () => {
    const income = add('u1', 5, 'A', '2026-12-01T00:00:00Z');
    expect(() => service.findOne('u2', income.id)).toThrow(NotFoundException);
    expect(() => service.remove('u2', income.id)).toThrow(NotFoundException);
    expect(service.findOne('u1', income.id).amount).toBe(5);
  });
});
