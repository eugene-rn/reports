import { pgTable, varchar, text, jsonb, timestamp } from 'drizzle-orm/pg-core';

export const reports = pgTable('reports', {
  id: varchar('id').primaryKey(),
  name: varchar('name').notNull(),
  description: text('description'),
  supportedFormats: varchar('supported_formats').array().notNull(),
  parametersSchema: jsonb('parameters_schema'),
  createdAt: timestamp('created_at').defaultNow(),
});

export type Report = typeof reports.$inferSelect;
