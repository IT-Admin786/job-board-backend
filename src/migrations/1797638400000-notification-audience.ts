import { MigrationInterface, QueryRunner } from 'typeorm';

export class NotificationAudience1797638400000 implements MigrationInterface {
  name = 'NotificationAudience1797638400000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "common"."notifications_audience_enum" AS ENUM('candidate', 'employer', 'staff')`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."notifications" ADD "audience" "common"."notifications_audience_enum"`,
    );
    // Existing rows, soft deleted ones included: a staff member's are in the
    // staff inbox; of a contact's, only "application received" went to the
    // job's manager (an employer), the rest went to the candidate.
    await queryRunner.query(
      `UPDATE "common"."notifications" SET "audience" = CASE WHEN "staff_id" IS NOT NULL THEN 'staff'::"common"."notifications_audience_enum" WHEN "type" = 'job_application_received' THEN 'employer'::"common"."notifications_audience_enum" ELSE 'candidate'::"common"."notifications_audience_enum" END`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."notifications" ALTER COLUMN "audience" SET NOT NULL`,
    );
    await queryRunner.query(
      `DROP INDEX "common"."IDX_NOTIFICATIONS_CONTACT_ID_READ_AT"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_NOTIFICATIONS_CONTACT_ID_AUDIENCE_READ_AT" ON "common"."notifications" ("contact_id", "audience", "read_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."notifications" ADD CONSTRAINT "CHK_NOTIFICATIONS_AUDIENCE" CHECK (("staff_id" IS NOT NULL) = ("audience" = 'staff'))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "common"."notifications" DROP CONSTRAINT "CHK_NOTIFICATIONS_AUDIENCE"`,
    );
    await queryRunner.query(
      `DROP INDEX "common"."IDX_NOTIFICATIONS_CONTACT_ID_AUDIENCE_READ_AT"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_NOTIFICATIONS_CONTACT_ID_READ_AT" ON "common"."notifications" ("contact_id", "read_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."notifications" DROP COLUMN "audience"`,
    );
    await queryRunner.query(`DROP TYPE "common"."notifications_audience_enum"`);
  }
}
