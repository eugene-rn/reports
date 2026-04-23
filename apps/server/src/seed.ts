import { createDb } from '@reports/db';
import { reports, sales } from '@reports/db';

const PRODUCTS = ['Widget A', 'Widget B', 'Gadget X', 'Gadget Y', 'Tool Z'];
const REGIONS = ['North', 'South', 'East', 'West', 'Central'];

const REPORTS_DATA = [
  {
    id: 'sales-summary',
    name: 'Sales Summary',
    description: 'Monthly sales summary by product and region',
    supportedFormats: ['xlsx', 'pdf'] as string[],
    parametersSchema: {
      type: 'object',
      properties: {
        dateFrom: { type: 'string', format: 'date', title: 'Date From' },
        dateTo: { type: 'string', format: 'date', title: 'Date To' },
      },
      required: ['dateFrom', 'dateTo'],
    },
  },
  {
    id: 'github-trending',
    name: 'GitHub Trending',
    description: 'Trending GitHub repositories by programming language',
    supportedFormats: ['xlsx', 'pdf'] as string[],
    parametersSchema: {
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
    },
  },
];

async function seed() {
  const db = createDb();

  for (const report of REPORTS_DATA) {
    await db.insert(reports).values(report).onConflictDoNothing().execute();
  }
  console.log('Reports seeded');

  const existing = await db.select({ id: sales.id }).from(sales).limit(1);
  if (existing.length > 0) {
    console.log('Sales already seeded, skipping');
    process.exit(0);
  }

  const rows = Array.from({ length: 100 }, () => ({
    product: PRODUCTS[Math.floor(Math.random() * PRODUCTS.length)]!,
    amount: (Math.random() * 9900 + 100).toFixed(2),
    region: REGIONS[Math.floor(Math.random() * REGIONS.length)]!,
    soldAt: new Date(
      Date.now() - Math.floor(Math.random() * 365 * 24 * 60 * 60 * 1000),
    ),
  }));

  await db.insert(sales).values(rows);
  console.log('Seeded 100 sales records');

  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
