import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobApplicationsNullableCandidateFields1789552000000 implements MigrationInterface {
  name = 'JobApplicationsNullableCandidateFields1789552000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // POST /job-applications/resume now only requires the file and jobId —
    // every other job_applications column below is optional at that entry
    // point, so they can no longer be NOT NULL. Dropping a NOT NULL
    // constraint never conflicts with existing data.
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ALTER COLUMN "contact_id" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ALTER COLUMN "firstname" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ALTER COLUMN "social_security_number" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ALTER COLUMN "primary_mobile" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ALTER COLUMN "is_authorized_to_work" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ALTER COLUMN "years_of_experience" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ALTER COLUMN "agree_to_terms" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ALTER COLUMN "e_signature" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Reversing this can fail if any row now has a NULL value in one of
    // these columns — that's expected; resolve the data before rolling back.
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ALTER COLUMN "e_signature" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ALTER COLUMN "agree_to_terms" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ALTER COLUMN "years_of_experience" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ALTER COLUMN "is_authorized_to_work" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ALTER COLUMN "primary_mobile" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ALTER COLUMN "social_security_number" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ALTER COLUMN "firstname" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ALTER COLUMN "contact_id" SET NOT NULL`,
    );
  }
}
