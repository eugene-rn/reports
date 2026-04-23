import { Module } from '@nestjs/common';
import { CoreModule } from './core/core.module';
import { ReportsModule } from './reports/reports.module';
import { ReportRunsModule } from './report-runs/report-runs.module';

@Module({
  imports: [CoreModule, ReportsModule, ReportRunsModule],
})
export class AppModule {}
