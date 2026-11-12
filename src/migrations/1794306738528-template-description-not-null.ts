import { MigrationInterface, QueryRunner } from 'typeorm';

// Existing templates get the start of their content as plain text, or their
// name when the content has no text, before the column becomes required.
const BACKFILL_DESCRIPTION = `COALESCE(
  NULLIF(
    LEFT(
      TRIM(REGEXP_REPLACE(REGEXP_REPLACE("content", '<[^>]+>', ' ', 'g'), '\\s+', ' ', 'g')),
      255
    ),
    ''
  ),
  "name"
)`;

export class TemplateDescriptionNotNull1794306738528 implements MigrationInterface {
  name = 'TemplateDescriptionNotNull1794306738528';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const table of ['job_profile_templates', 'job_benefit_templates']) {
      await queryRunner.query(
        `UPDATE "job"."${table}" SET "description" = ${BACKFILL_DESCRIPTION} WHERE "description" IS NULL`,
      );
      await queryRunner.query(
        `ALTER TABLE "job"."${table}" ALTER COLUMN "description" SET NOT NULL`,
      );
    }
  }

  // The backfilled descriptions are kept; only the constraint is lifted.
  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const table of ['job_benefit_templates', 'job_profile_templates']) {
      await queryRunner.query(
        `ALTER TABLE "job"."${table}" ALTER COLUMN "description" DROP NOT NULL`,
      );
    }
  }
}
