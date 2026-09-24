import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobAttachmentsJobApplicationIdRequired1789550000000 implements MigrationInterface {
  name = 'JobAttachmentsJobApplicationIdRequired1789550000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // jobApplicationId is now mandatory (JBB-46 follow-up) — standalone
    // resume uploads are no longer supported. Rows created while that was
    // allowed have no application to attach to and can't be backfilled.
    // Deciding what to do with them (delete vs. investigate further) is a
    // data decision, not something this migration should make silently —
    // it refuses to run if any exist, rather than deleting rows that could
    // be real, in-review candidate data in some environment.
    const [{ count }] = (await queryRunner.query(
      `SELECT COUNT(*) FROM "job"."job_attachments" WHERE "job_application_id" IS NULL`,
    )) as [{ count: string }];

    if (Number(count) > 0) {
      throw new Error(
        `Cannot make job_attachments.job_application_id NOT NULL: ${count} row(s) still have a NULL value. ` +
          'Resolve them manually (delete or backfill a job_application_id) before re-running this migration.',
      );
    }

    await queryRunner.query(
      `ALTER TABLE "job"."job_attachments" ALTER COLUMN "job_application_id" SET NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_attachments" ALTER COLUMN "job_application_id" DROP NOT NULL`,
    );
  }
}
