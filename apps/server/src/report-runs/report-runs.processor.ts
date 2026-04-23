import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { ReportRunsService } from './report-runs.service';
import { GeneratorsRegistry } from '../generators/generators.registry';
import { StorageService } from '../core/storage/storage.service';
import { ReportFormat } from '../generators/generator.interface';

@Processor('report-generation')
export class ReportRunsProcessor extends WorkerHost {
  private readonly logger = new Logger(ReportRunsProcessor.name);

  constructor(
    private readonly reportRunsService: ReportRunsService,
    private readonly generatorsRegistry: GeneratorsRegistry,
    private readonly storageService: StorageService,
  ) {
    super();
  }

  async process(job: Job<{ runId: string }>): Promise<void> {
    const { runId } = job.data;
    this.logger.log(`Processing run ${runId}`);

    await this.reportRunsService.updateStatus(runId, 'running', {
      startedAt: new Date(),
    });

    try {
      const run = await this.reportRunsService.findOne(runId);
      const generator = this.generatorsRegistry.get(run.reportId);
      if (!generator) {
        throw new Error(
          `No generator registered for reportId: ${run.reportId}`,
        );
      }

      const format = run.format as ReportFormat;
      const buffer = await generator.generate(
        (run.parameters ?? {}) as Record<string, unknown>,
        format,
      );

      const s3Key = await this.storageService.upload(
        buffer,
        `${runId}.${format}`,
      );

      await this.reportRunsService.updateStatus(runId, 'completed', {
        filePath: s3Key,
        completedAt: new Date(),
      });

      this.logger.log(`Run ${runId} completed → ${s3Key}`);
    } catch (err) {
      const errorMessage = (err as Error).message;
      this.logger.error(`Run ${runId} failed: ${errorMessage}`);
      await this.reportRunsService.updateStatus(runId, 'failed', {
        errorMessage,
        completedAt: new Date(),
      });
      throw err;
    }
  }
}
