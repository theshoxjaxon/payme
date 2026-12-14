import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Income } from './income.entity.js';

export interface IncomeFilter {
  from?: Date;
  to?: Date;
  source?: string;
}

/**
 * Kirimlar ombori. UsersRepository kabi hozircha xotirada saqlaydi:
 * baza ulanganda faqat shu klass almashtiriladi.
 */
@Injectable()
export class IncomesRepository {
  private readonly byId = new Map<string, Income>();

  create(data: Omit<Income, 'id' | 'createdAt'>): Income {
    const income: Income = { ...data, id: randomUUID(), createdAt: new Date() };
    this.byId.set(income.id, income);
    return { ...income };
  }

  findOne(userId: string, id: string): Income | null {
    const income = this.byId.get(id);
    return income && income.userId === userId ? { ...income } : null;
  }

  /** Foydalanuvchining filtrga mos kirimlari, eng yangisi birinchi. */
  findAll(userId: string, filter: IncomeFilter): Income[] {
    const source = filter.source?.toLowerCase();
    return [...this.byId.values()]
      .filter(
        (i) =>
          i.userId === userId &&
          (!filter.from || i.receivedAt >= filter.from) &&
          (!filter.to || i.receivedAt <= filter.to) &&
          (!source || i.source.toLowerCase() === source),
      )
      .sort((a, b) => b.receivedAt.getTime() - a.receivedAt.getTime())
      .map((i) => ({ ...i }));
  }

  delete(userId: string, id: string): boolean {
    const income = this.byId.get(id);
    if (!income || income.userId !== userId) return false;
    return this.byId.delete(id);
  }
}
