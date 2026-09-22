import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobAttachmentsNullableJobApplication1789465323648 implements MigrationInterface {
  name = 'JobAttachmentsNullableJobApplication1789465323648';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Resumes can now be uploaded standalone (no job application yet) — see
    // POST /job-applications/resume. The existing FK/CASCADE still applies
    // whenever job_application_id is set; NULL rows are simply exempt.
    await queryRunner.query(
      `ALTER TABLE "job"."job_attachments" ALTER COLUMN "job_application_id" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_attachments" ALTER COLUMN "job_application_id" SET NOT NULL`,
    );
  }
}
