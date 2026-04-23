import { Global, Inject, Module, OnModuleDestroy } from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import { drizzle, NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from '@reports/db';

export const DRIZZLE_TOKEN = 'DRIZZLE_TOKEN';
const POOL_TOKEN = 'POOL_TOKEN';

export type DrizzleDb = NodePgDatabase<typeof schema>;

@Injectable()
class PoolShutdownService implements OnModuleDestroy {
  constructor(@Inject(POOL_TOKEN) private readonly pool: Pool) {}

  async onModuleDestroy() {
    await this.pool.end();
  }
}

@Global()
@Module({
  providers: [
    {
      provide: POOL_TOKEN,
      useFactory: () =>
        new Pool({ connectionString: process.env.DATABASE_URL }),
    },
    {
      provide: DRIZZLE_TOKEN,
      useFactory: (pool: Pool): DrizzleDb => drizzle(pool, { schema }),
      inject: [POOL_TOKEN],
    },
    PoolShutdownService,
  ],
  exports: [DRIZZLE_TOKEN],
})
export class DatabaseModule {}
