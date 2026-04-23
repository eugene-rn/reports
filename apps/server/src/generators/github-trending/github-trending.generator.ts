import { Injectable, Logger } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import * as ExcelJS from 'exceljs';
import { ReportFormat } from '../generator.interface';
import { BaseReportGenerator } from '../base-report.generator';

interface GitHubRepo {
  full_name: string;
  description: string | null;
  stargazers_count: number;
  language: string | null;
  html_url: string;
}

type GitHubData = { language: string; repos: GitHubRepo[] };

@Injectable()
export class GitHubTrendingGenerator extends BaseReportGenerator {
  readonly reportId = 'github-trending';
  readonly name = 'GitHub Trending';
  readonly description = 'Trending GitHub repositories by programming language';
  readonly supportedFormats: ReportFormat[] = ['xlsx', 'pdf'];
  readonly parametersSchema: Record<string, unknown> = {
    type: 'object',
    properties: {
      language: {
        type: 'string',
        title: 'Programming Language',
        default: 'typescript',
      },
      limit: {
        type: 'number',
        title: 'Number of Results',
        default: 10,
        minimum: 1,
        maximum: 30,
      },
    },
    required: ['language'],
  };

  private readonly logger = new Logger(GitHubTrendingGenerator.name);

  protected async fetchData(
    params: Record<string, unknown>,
  ): Promise<GitHubData> {
    const language = (params.language as string) || 'typescript';
    const limit = Math.min(Number(params.limit ?? 10), 30);

    this.logger.log(
      `Fetching GitHub trending: language=${language}, limit=${limit}`,
    );

    const url = `https://api.github.com/search/repositories?q=language:${encodeURIComponent(language)}&sort=stars&order=desc&per_page=${limit}`;
    const headers: Record<string, string> = {
      'User-Agent': 'reports-platform/1.0',
    };
    if (process.env.GITHUB_TOKEN)
      headers['Authorization'] = `Bearer ${process.env.GITHUB_TOKEN}`;

    const response = await fetch(url, { headers });
    if (!response.ok) {
      throw new Error(
        `GitHub API error: ${response.status} ${response.statusText}`,
      );
    }

    const data = (await response.json()) as { items: GitHubRepo[] };
    return { language, repos: data.items.slice(0, limit) };
  }

  protected async renderXlsx(data: unknown): Promise<Buffer> {
    const { language, repos } = data as GitHubData;
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(`GitHub Trending — ${language}`);

    sheet.columns = [
      { header: '#', key: 'index', width: 5 },
      { header: 'Repository', key: 'name', width: 35 },
      { header: 'Description', key: 'description', width: 50 },
      { header: 'Stars', key: 'stars', width: 12 },
      { header: 'URL', key: 'url', width: 50 },
    ];

    sheet.getRow(1).font = { bold: true };

    repos.forEach((repo, i) => {
      sheet.addRow({
        index: i + 1,
        name: repo.full_name,
        description: repo.description ?? '',
        stars: repo.stargazers_count,
        url: repo.html_url,
      });
    });

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

  protected renderPdf(data: unknown): Promise<Buffer> {
    const { language, repos } = data as GitHubData;
    return new Promise((resolve) => {
      const doc = new PDFDocument({ margin: 50 });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));

      doc
        .fontSize(20)
        .font('Helvetica-Bold')
        .text(`GitHub Trending — ${language}`, { align: 'center' });

      doc.moveDown(0.5);
      doc
        .fontSize(10)
        .font('Helvetica')
        .fillColor('#888888')
        .text(`Generated: ${new Date().toUTCString()}`, { align: 'center' });

      doc.moveDown(1);
      doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#cccccc').stroke();
      doc.moveDown(0.5);

      repos.forEach((repo, i) => {
        doc
          .fontSize(13)
          .font('Helvetica-Bold')
          .fillColor('#000000')
          .text(`${i + 1}. ${repo.full_name}`);

        doc
          .fontSize(10)
          .font('Helvetica')
          .fillColor('#555555')
          .text(repo.description ?? 'No description', { indent: 10 });

        doc
          .fontSize(9)
          .fillColor('#888888')
          .text(
            `${repo.stargazers_count.toLocaleString()} stars  |  ${repo.html_url}`,
            { indent: 10 },
          );

        doc.moveDown(0.8);
      });

      doc.end();
    });
  }
}
