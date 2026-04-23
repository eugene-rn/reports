import { pgTable, uuid, varchar, numeric, timestamp } from 'drizzle-orm/pg-core';

export const sales = pgTable('sales', {
  id: uuid('id').primaryKey().defaultRandom(),
  product: varchar('product').notNull(),
  amount: numeric('amount', { precision: 10, scale: 2 }).notNull(),
  region: varchar('region').notNull(),
  soldAt: timestamp('sold_at').notNull(),
});
