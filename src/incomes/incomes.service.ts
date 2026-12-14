import { Injectable, NotFoundException } from '@nestjs/common';
import { IncomesRepository } from './incomes.repository.js';
import type { Income } from './income.entity.js';
import type {
  CreateIncomeDto,
  IncomeStatsQuery,
  ListIncomesQuery,
} from './incomes.schemas.js';

export interface IncomeGroup {
  key: string;
  total: number;
  count: number;
}

export interface IncomeStats {
  from: Date | null;
  to: Date | null;
  total: number;
  count: number;
  average: number;
  max: number;
  bySource: IncomeGroup[];
  byPeriod: IncomeGroup[];
}

@Injectable()
export class IncomesService {
  constructor(private readonly incomes: IncomesRepository) {}

  create(userId: string, dto: CreateIncomeDto): Income {
    return this.incomes.create({
      userId,
      amount: dto.amount,
      source: dto.source,
      note: dto.note ?? null,
      receivedAt: dto.receivedAt ?? new Date(),
    });
  }

  list(userId: string, query: ListIncomesQuery) {
    const all = this.incomes.findAll(userId, query);
    return {
      items: all.slice(query.offset, query.offset + query.limit),
      total: all.length,
      limit: query.limit,
      offset: query.offset,
    };
  }

  findOne(userId: string, id: string): Income {
    const income = this.incomes.findOne(userId, id);
    if (!income) throw new NotFoundException('Kirim topilmadi');
    return income;
  }

  remove(userId: string, id: string): void {
    if (!this.incomes.delete(userId, id)) {
      throw new NotFoundException('Kirim topilmadi');
    }
  }

  /** Monitoring: tanlangan davrdagi jami, o'rtacha, manba va kun/oy kesimida. */
  stats(userId: string, query: IncomeStatsQuery): IncomeStats {
    const items = this.incomes.findAll(userId, query);
    const total = items.reduce((sum, i) => sum + i.amount, 0);
    const periodKey = (d: Date) =>
      query.groupBy === 'month'
        ? d.toISOString().slice(0, 7)
        : d.toISOString().slice(0, 10);

    return {
      from: query.from ?? null,
      to: query.to ?? null,
      total,
      count: items.length,
      average: items.length ? Math.round(total / items.length) : 0,
      max: items.reduce((m, i) => Math.max(m, i.amount), 0),
      // Manbalar eng ko'p pul kelganidan boshlab, davrlar xronologik tartibda.
      bySource: group(items, (i) => i.source).sort((a, b) => b.total - a.total),
      byPeriod: group(items, (i) => periodKey(i.receivedAt)).sort((a, b) =>
        a.key.localeCompare(b.key),
      ),
    };
  }
}

function group(items: Income[], keyOf: (i: Income) => string): IncomeGroup[] {
  const groups = new Map<string, IncomeGroup>();
  for (const item of items) {
    const key = keyOf(item);
    const g = groups.get(key) ?? { key, total: 0, count: 0 };
    g.total += item.amount;
    g.count += 1;
    groups.set(key, g);
  }
  return [...groups.values()];
}
