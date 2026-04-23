import { Inject, Injectable } from '@nestjs/common';
import { gte, lte, and } from 'drizzle-orm';
import * as ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { DRIZZLE_TOKEN, DrizzleDb } from '../../core/database/database.module';
import { sales } from '@reports/db';
import { ReportFormat } from '../generator.interface';
import { BaseReportGenerator } from '../base-report.generator';

type SalesRow = {
  product: string;
  region: string;
  amount: string;
  soldAt: Date | null;
};

@Injectable()
export class SalesSummaryGenerator extends BaseReportGenerator {
  readonly reportId = 'sales-summary';
  readonly name = 'Sales Summary';
  readonly description = 'Monthly sales summary by product and region';
  readonly supportedFormats: ReportFormat[] = ['xlsx', 'pdf'];
  readonly parametersSchema: Record<string, unknown> = {
    type: 'object',
    properties: {
      dateFrom: { type: 'string', format: 'date', title: 'Date From' },
      dateTo: { type: 'string', format: 'date', title: 'Date To' },
    },
    required: ['dateFrom', 'dateTo'],
  };

  constructor(@Inject(DRIZZLE_TOKEN) private readonly db: DrizzleDb) {
    super();
  }

  protected async fetchData(
    params: Record<string, unknown>,
  ): Promise<SalesRow[]> {
    const dateFrom = new Date(params.dateFrom as string);
    const dateTo = new Date(params.dateTo as string);
    return this.db
      .select()
      .from(sales)
      .where(and(gte(sales.soldAt, dateFrom), lte(sales.soldAt, dateTo)));
  }

  protected async renderXlsx(data: unknown): Promise<Buffer> {
    const rows = data as SalesRow[];
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Sales Summary');

    sheet.columns = [
      { header: 'Product', key: 'product', width: 20 },
      { header: 'Region', key: 'region', width: 15 },
      { header: 'Amount', key: 'amount', width: 15 },
      { header: 'Sold At', key: 'soldAt', width: 22 },
    ];

    sheet.getRow(1).font = { bold: true };

    for (const row of rows) {
      sheet.addRow({
        product: row.product,
        region: row.region,
        amount: parseFloat(row.amount),
        soldAt: row.soldAt?.toISOString() ?? '',
      });
    }

    const totalRow = sheet.addRow({
      product: 'TOTAL',
      amount: rows.reduce((sum, r) => sum + parseFloat(r.amount), 0),
    });
    totalRow.font = { bold: true };

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

  protected renderPdf(data: unknown): Promise<Buffer> {
    const rows = data as SalesRow[];
    return new Promise((resolve) => {
      const doc = new PDFDocument({ margin: 50 });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));

      doc
        .fontSize(20)
        .font('Helvetica-Bold')
        .text('Sales Summary', { align: 'center' });
      doc.moveDown(0.5);
      doc
        .fontSize(10)
        .font('Helvetica')
        .fillColor('#888888')
        .text(`Generated: ${new Date().toUTCString()}`, { align: 'center' });
      doc.moveDown(1);
      doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#cccccc').stroke();
      doc.moveDown(0.5);

      for (const row of rows) {
        doc
          .fontSize(11)
          .font('Helvetica-Bold')
          .fillColor('#000000')
          .text(`${row.product} — ${row.region}`, { continued: true })
          .font('Helvetica')
          .text(`  $${parseFloat(row.amount).toFixed(2)}`);
        doc
          .fontSize(9)
          .fillColor('#888888')
          .text(row.soldAt?.toLocaleDateString() ?? '', { indent: 10 });
        doc.moveDown(0.3);
      }

      const total = rows.reduce((sum, r) => sum + parseFloat(r.amount), 0);
      doc.moveDown(0.5);
      doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#cccccc').stroke();
      doc.moveDown(0.5);
      doc
        .fontSize(13)
        .font('Helvetica-Bold')
        .fillColor('#000000')
        .text(`TOTAL: $${total.toFixed(2)}`);

      doc.end();
    });
  }
}
