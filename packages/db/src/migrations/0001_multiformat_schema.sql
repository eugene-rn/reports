ALTER TABLE "reports" DROP COLUMN "output_format";
--> statement-breakpoint
ALTER TABLE "reports" ADD COLUMN "supported_formats" varchar[] NOT NULL DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "reports" ALTER COLUMN "supported_formats" DROP DEFAULT;
--> statement-breakpoint
ALTER TABLE "report_runs" ADD COLUMN "format" varchar NOT NULL DEFAULT 'xlsx';
--> statement-breakpoint
ALTER TABLE "report_runs" ALTER COLUMN "format" DROP DEFAULT;
