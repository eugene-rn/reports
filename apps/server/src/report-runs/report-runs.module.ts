import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ReportRunsController } from './report-runs.controller';
import { ReportRunsService } from './report-runs.service';
import { ReportRunsProcessor } from './report-runs.processor';
import { GeneratorsModule } from '../generators/generators.module';

@Module({
  imports: [
    BullModule.registerQueue({ name: 'report-generation' }),
    GeneratorsModule,
  ],
  controllers: [ReportRunsController],
  providers: [ReportRunsService, ReportRunsProcessor],
})
export class ReportRunsModule {}
