import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobAttachmentsResumeParsingAndApplicationEmail1789460955373 implements MigrationInterface {
  name = 'JobAttachmentsResumeParsingAndApplicationEmail1789460955373';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ADD "email" character varying(255)`,
    );
    await queryRunner.query(
      `CREATE TYPE "job"."job_attachments_status_enum" AS ENUM('uploaded', 'parse_pending', 'parsed', 'parse_failed')`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_attachments" ADD "mime_type" character varying(255)`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_attachments" ADD "size" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_attachments" ADD "status" "job"."job_attachments_status_enum" NOT NULL DEFAULT 'uploaded'`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_attachments" ADD "parsed_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_attachments" ADD "parsed_data" jsonb`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_attachments" ADD "parse_error" text`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_attachments" ADD "parse_attempts" integer NOT NULL DEFAULT 0`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_attachments" DROP COLUMN "parse_attempts"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_attachments" DROP COLUMN "parse_error"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_attachments" DROP COLUMN "parsed_data"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_attachments" DROP COLUMN "parsed_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_attachments" DROP COLUMN "status"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_attachments" DROP COLUMN "size"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_attachments" DROP COLUMN "mime_type"`,
    );
    await queryRunner.query(`DROP TYPE "job"."job_attachments_status_enum"`);
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" DROP COLUMN "email"`,
    );
  }
}
