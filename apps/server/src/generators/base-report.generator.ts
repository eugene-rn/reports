import { IReportGenerator, ReportFormat } from './generator.interface';

export abstract class BaseReportGenerator implements IReportGenerator {
  abstract readonly reportId: string;
  abstract readonly name: string;
  abstract readonly description: string;
  abstract readonly supportedFormats: ReportFormat[];
  abstract readonly parametersSchema: Record<string, unknown>;

  protected abstract fetchData(
    params: Record<string, unknown>,
  ): Promise<unknown>;
  protected abstract renderXlsx(data: unknown): Promise<Buffer>;
  protected abstract renderPdf(data: unknown): Promise<Buffer>;

  async generate(
    params: Record<string, unknown>,
    format: ReportFormat,
  ): Promise<Buffer> {
    const data = await this.fetchData(params);
    if (format === 'pdf') return this.renderPdf(data);
    return this.renderXlsx(data);
  }
}
