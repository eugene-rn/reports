import { Module } from '@nestjs/common';
import { SalesSummaryGenerator } from './sales-summary/sales-summary.generator';
import { GitHubTrendingGenerator } from './github-trending/github-trending.generator';
import { GeneratorsRegistry } from './generators.registry';
import { IReportGenerator, REPORT_GENERATORS } from './generator.interface';

const GENERATOR_CLASSES = [SalesSummaryGenerator, GitHubTrendingGenerator];

@Module({
  providers: [
    ...GENERATOR_CLASSES,
    {
      provide: REPORT_GENERATORS,
      useFactory: (...generators: IReportGenerator[]) => generators,
      inject: GENERATOR_CLASSES,
    },
    GeneratorsRegistry,
  ],
  exports: [GeneratorsRegistry, REPORT_GENERATORS],
})
export class GeneratorsModule {}
