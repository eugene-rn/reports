import { pgTable, uuid, varchar, jsonb, text, timestamp } from 'drizzle-orm/pg-core';
import { reports } from './reports';

export const reportRuns = pgTable('report_runs', {
  id: uuid('id').primaryKey().defaultRandom(),
  reportId: varchar('report_id').notNull().references(() => reports.id),
  status: varchar('status').notNull().default('pending'),
  format: varchar('format').notNull(),
  parameters: jsonb('parameters'),
  filePath: varchar('file_path'),
  errorMessage: text('error_message'),
  startedAt: timestamp('started_at'),
  completedAt: timestamp('completed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export type ReportRun = typeof reportRuns.$inferSelect;
export type CreateReportRun = Pick<typeof reportRuns.$inferInsert, 'reportId' | 'format' | 'parameters'>;
