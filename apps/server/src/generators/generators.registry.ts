import { Inject, Injectable } from '@nestjs/common';
import { IReportGenerator, REPORT_GENERATORS } from './generator.interface';

@Injectable()
export class GeneratorsRegistry {
  private readonly registry = new Map<string, IReportGenerator>();

  constructor(@Inject(REPORT_GENERATORS) generators: IReportGenerator[]) {
    for (const generator of generators) {
      this.registry.set(generator.reportId, generator);
    }
  }

  get(reportId: string): IReportGenerator | undefined {
    return this.registry.get(reportId);
  }
}
