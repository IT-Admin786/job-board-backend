import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobLanguagesAndAttachmentsTables1784806278036 implements MigrationInterface {
  name = 'JobLanguagesAndAttachmentsTables1784806278036';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "job"."application_languages_speaking_ability_enum" AS ENUM('None', 'Basic', 'Moderate', 'Fluent')`,
    );
    await queryRunner.query(
      `CREATE TYPE "job"."application_languages_reading_ability_enum" AS ENUM('None', 'Basic', 'Moderate', 'Fluent')`,
    );
    await queryRunner.query(
      `CREATE TYPE "job"."application_languages_writing_ability_enum" AS ENUM('None', 'Basic', 'Moderate', 'Fluent')`,
    );
    await queryRunner.query(
      `CREATE TABLE "job"."application_languages" ("language_name" character varying(255) NOT NULL, "speaking_ability" "job"."application_languages_speaking_ability_enum" NOT NULL DEFAULT 'None', "reading_ability" "job"."application_languages_reading_ability_enum" NOT NULL DEFAULT 'None', "writing_ability" "job"."application_languages_writing_ability_enum" NOT NULL DEFAULT 'None', "application_language_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "job_application_id" uuid NOT NULL, CONSTRAINT "PK_a140e6dadc0a668802409b61eac" PRIMARY KEY ("application_language_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "job"."job_attachments" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "job_attachment_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "job_application_id" uuid NOT NULL, "name" character varying(255) NOT NULL, "attachment_url" text NOT NULL, CONSTRAINT "PK_11f8c9821b7954d10056a77bfca" PRIMARY KEY ("job_attachment_id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ADD "updated_at" TIMESTAMP DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ADD "deleted_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."application_languages" ADD CONSTRAINT "FK_6a876ef8813b20f8f893dd66ad7" FOREIGN KEY ("job_application_id") REFERENCES "job"."job_applications"("job_application_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_attachments" ADD CONSTRAINT "FK_0a3e2a2bee84a2ac23f991358b7" FOREIGN KEY ("job_application_id") REFERENCES "job"."job_applications"("job_application_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_attachments" DROP CONSTRAINT "FK_0a3e2a2bee84a2ac23f991358b7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."application_languages" DROP CONSTRAINT "FK_6a876ef8813b20f8f893dd66ad7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" DROP COLUMN "deleted_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" DROP COLUMN "updated_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" DROP COLUMN "created_at"`,
    );
    await queryRunner.query(`DROP TABLE "job"."job_attachments"`);
    await queryRunner.query(`DROP TABLE "job"."application_languages"`);
    await queryRunner.query(
      `DROP TYPE "job"."application_languages_writing_ability_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE "job"."application_languages_reading_ability_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE "job"."application_languages_speaking_ability_enum"`,
    );
  }
}
