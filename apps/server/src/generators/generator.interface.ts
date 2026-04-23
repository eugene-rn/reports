export type ReportFormat = 'xlsx' | 'pdf';

export interface IReportGenerator {
  readonly reportId: string;
  readonly name: string;
  readonly description: string;
  readonly supportedFormats: ReportFormat[];
  readonly parametersSchema: Record<string, unknown>;
  generate(
    params: Record<string, unknown>,
    format: ReportFormat,
  ): Promise<Buffer>;
}

export const REPORT_GENERATORS = Symbol('REPORT_GENERATORS');
