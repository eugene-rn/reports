import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { desc, eq } from 'drizzle-orm';
import { DRIZZLE_TOKEN, DrizzleDb } from '../core/database/database.module';
import { reportRuns, reports } from '@reports/db';
import { CreateRunDto } from './dto/create-run.dto';

export type RunStatus = 'pending' | 'running' | 'completed' | 'failed';

@Injectable()
export class ReportRunsService {
  constructor(@Inject(DRIZZLE_TOKEN) private readonly db: DrizzleDb) {}

  async create(dto: CreateRunDto) {
    const [report] = await this.db
      .select({ id: reports.id, supportedFormats: reports.supportedFormats })
      .from(reports)
      .where(eq(reports.id, dto.reportId));

    if (!report) {
      throw new NotFoundException(`Report '${dto.reportId}' not found`);
    }

    if (!report.supportedFormats.includes(dto.format)) {
      throw new BadRequestException(
        `Format '${dto.format}' is not supported by report '${dto.reportId}'. Supported: ${report.supportedFormats.join(', ')}`,
      );
    }

    const [run] = await this.db
      .insert(reportRuns)
      .values({
        reportId: dto.reportId,
        format: dto.format,
        parameters: dto.parameters ?? {},
      })
      .returning({ id: reportRuns.id });
    return run;
  }

  findAll() {
    return this.db
      .select({
        id: reportRuns.id,
        reportId: reportRuns.reportId,
        status: reportRuns.status,
        format: reportRuns.format,
        parameters: reportRuns.parameters,
        createdAt: reportRuns.createdAt,
        completedAt: reportRuns.completedAt,
      })
      .from(reportRuns)
      .orderBy(desc(reportRuns.createdAt));
  }

  async findOne(id: string) {
    const [run] = await this.db
      .select()
      .from(reportRuns)
      .where(eq(reportRuns.id, id));
    if (!run) throw new NotFoundException(`ReportRun ${id} not found`);
    return run;
  }

  async updateStatus(
    id: string,
    status: RunStatus,
    extra: Partial<{
      startedAt: Date;
      completedAt: Date;
      filePath: string;
      errorMessage: string;
    }> = {},
  ) {
    await this.db
      .update(reportRuns)
      .set({ status, ...extra })
      .where(eq(reportRuns.id, id));
  }
}
