import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { IncomesService } from './incomes.service.js';
import {
  createIncomeSchema,
  incomeIdSchema,
  incomeStatsQuerySchema,
  listIncomesQuerySchema,
  type CreateIncomeDto,
  type IncomeStatsQuery,
  type ListIncomesQuery,
} from './incomes.schemas.js';
import type { User } from '../users/user.entity.js';

/** Pul kirimlari monitoringi. Hamma route token talab qiladi (global guard). */
@Controller('incomes')
export class IncomesController {
  constructor(private readonly incomes: IncomesService) {}

  /** Yangi kirim qo'shish. */
  @Post()
  create(
    @CurrentUser() user: User,
    @Body({ schema: createIncomeSchema }) body: CreateIncomeDto,
  ) {
    return this.incomes.create(user.id, body);
  }

  /** Kirimlar ro'yxati: ?from&to&source&limit&offset */
  @Get()
  list(
    @CurrentUser() user: User,
    @Query({ schema: listIncomesQuerySchema }) query: ListIncomesQuery,
  ) {
    return this.incomes.list(user.id, query);
  }

  /** Statistika: ?from&to&groupBy=day|month. ':id' dan oldin turishi shart. */
  @Get('stats')
  stats(
    @CurrentUser() user: User,
    @Query({ schema: incomeStatsQuerySchema }) query: IncomeStatsQuery,
  ) {
    return this.incomes.stats(user.id, query);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: User,
    @Param('id', { schema: incomeIdSchema }) id: string,
  ) {
    return this.incomes.findOne(user.id, id);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @CurrentUser() user: User,
    @Param('id', { schema: incomeIdSchema }) id: string,
  ) {
    this.incomes.remove(user.id, id);
  }
}
