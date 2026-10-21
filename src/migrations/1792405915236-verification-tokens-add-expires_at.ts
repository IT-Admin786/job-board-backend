import { MigrationInterface, QueryRunner } from 'typeorm';

export class VerificationTokensAddExpiresAt1792405915236 implements MigrationInterface {
  name = 'VerificationTokensAddExpiresAt1792405915236';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."verification_tokens" ADD "expires_at" TIMESTAMP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TYPE "blog"."tags_status_enum" ADD VALUE 'all'`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_JOB_APPLICATION_PRIMARY_MOBILE_JOB_ID" ON "job"."job_applications"  ("primary_mobile", "job_id") WHERE deleted_at IS NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_JOB_APPLICATION_EMAIL_JOB_ID" ON "job"."job_applications"  ("email", "job_id") WHERE deleted_at IS NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "job"."UQ_JOB_APPLICATION_EMAIL_JOB_ID"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."UQ_JOB_APPLICATION_PRIMARY_MOBILE_JOB_ID"`,
    );
    await queryRunner.query(
      `CREATE TYPE "blog"."tags_status_enum_old" AS ENUM('active', 'inactive')`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."tags" ALTER COLUMN "status" TYPE "blog"."tags_status_enum_old" USING "status"::"text"::"blog"."tags_status_enum_old"`,
    );
    await queryRunner.query(`DROP TYPE "blog"."tags_status_enum"`);
    await queryRunner.query(
      `ALTER TYPE "blog"."tags_status_enum_old" RENAME TO "tags_status_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."verification_tokens" DROP COLUMN "expires_at"`,
    );
  }
}
