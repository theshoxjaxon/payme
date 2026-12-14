import { Module } from '@nestjs/common';
import { IncomesController } from './incomes.controller.js';
import { IncomesRepository } from './incomes.repository.js';
import { IncomesService } from './incomes.service.js';

@Module({
  controllers: [IncomesController],
  providers: [IncomesService, IncomesRepository],
})
export class IncomesModule {}
