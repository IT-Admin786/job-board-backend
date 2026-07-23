import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateJobApplicationTable1784793293699 implements MigrationInterface {
  name = 'CreateJobApplicationTable1784793293699';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "job"."job_applications_gender_enum" AS ENUM('MALE', 'FEMALE', 'PERFER_NOT_TO_SAY')`,
    );
    await queryRunner.query(
      `CREATE TYPE "job"."job_applications_status_enum" AS ENUM('draft', 'applied', 'shortlisted', 'hired', 'rejected')`,
    );
    await queryRunner.query(
      `CREATE TABLE "job"."job_applications" ("job_application_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "contact_id" uuid NOT NULL, "job_id" uuid NOT NULL, "firstname" character varying(100) NOT NULL, "middlename" character varying(100), "lastname" character varying(100), "has_worked_here_before" boolean NOT NULL DEFAULT false, "social_security_number" character varying(255) NOT NULL, "primary_mobile_country_code" character varying(10) NOT NULL, "primary_mobile" character varying(20) NOT NULL, "alternate_mobile_country_code" character varying(10), "alternate_mobile" character varying(20), "is_authorized_to_work" boolean NOT NULL, "willing_to_relocate" boolean, "gender" "job"."job_applications_gender_enum", "dob" date, "ethnicity" character varying(255), "referral_source" character varying(255), "years_of_experience" numeric NOT NULL, "cover_letter" text, "agree_to_terms" boolean NOT NULL, "e_signature" text NOT NULL, "status" "job"."job_applications_status_enum" NOT NULL DEFAULT 'draft', "reviewed_at" TIMESTAMP, "reviewed_by" uuid, "applied_at" TIMESTAMP, "remark" character varying(255), CONSTRAINT "PK_474fd4ba2ff77238434570c6630" PRIMARY KEY ("job_application_id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ADD CONSTRAINT "FK_256c51482325be7da3ded267e51" FOREIGN KEY ("contact_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ADD CONSTRAINT "FK_c3999006594d0112ae19443cf27" FOREIGN KEY ("reviewed_by") REFERENCES "auth"."contacts"("contact_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" DROP CONSTRAINT "FK_c3999006594d0112ae19443cf27"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" DROP CONSTRAINT "FK_256c51482325be7da3ded267e51"`,
    );
    await queryRunner.query(`DROP TABLE "job"."job_applications"`);
    await queryRunner.query(`DROP TYPE "job"."job_applications_status_enum"`);
    await queryRunner.query(`DROP TYPE "job"."job_applications_gender_enum"`);
  }
}
