import {
  Body,
  Controller,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Post,
  Redirect,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { ReportRunsService } from './report-runs.service';
import { StorageService } from '../core/storage/storage.service';
import { CreateRunDto } from './dto/create-run.dto';

@Controller('report-runs')
export class ReportRunsController {
  constructor(
    private readonly reportRunsService: ReportRunsService,
    private readonly storageService: StorageService,
    @InjectQueue('report-generation') private readonly queue: Queue,
  ) {}

  @Post()
  @HttpCode(201)
  async createRun(@Body() dto: CreateRunDto) {
    const run = await this.reportRunsService.create(dto);
    await this.queue.add('generate', { runId: run.id });
    return { id: run.id };
  }

  @Get()
  listRuns() {
    return this.reportRunsService.findAll();
  }

  @Get(':id')
  getRun(@Param('id') id: string) {
    return this.reportRunsService.findOne(id);
  }

  @Get(':id/download')
  @Redirect()
  async download(@Param('id') id: string) {
    const run = await this.reportRunsService.findOne(id);
    if (!run.filePath) {
      throw new NotFoundException('File not ready yet');
    }
    const url = await this.storageService.getPresignedDownloadUrl(run.filePath);
    return { url, statusCode: 302 };
  }
}
