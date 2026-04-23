import { Inject, Injectable } from '@nestjs/common';
import { DRIZZLE_TOKEN, DrizzleDb } from '../core/database/database.module';
import { reports } from '@reports/db';

@Injectable()
export class ReportsService {
  constructor(@Inject(DRIZZLE_TOKEN) private readonly db: DrizzleDb) {}

  listReports() {
    return this.db.select().from(reports);
  }
}
