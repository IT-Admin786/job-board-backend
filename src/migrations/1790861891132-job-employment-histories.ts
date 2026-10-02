import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobEmploymentHistories1790861891132 implements MigrationInterface {
  name = 'JobEmploymentHistories1790861891132';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "job"."job_employment_histories" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "school_id" uuid, "school_name" character varying(100) NOT NULL, "title" character varying(100) NOT NULL, "employer_address_line_1" character varying, "employer_address_line_2" character varying, "employer_name" character varying(100), "employer_state" character varying, "employer_city" character varying, "employer_zipcode" character varying, "employer_mobile" character varying(20), "employer_email" character varying(255), "supervisor_name" character varying(100), "supervisor_mobile" character varying(20), "supervisor_email" character varying(255), "from_date" date NOT NULL, "to_date" date, "can_contact_employer" boolean NOT NULL DEFAULT true, "reason_for_leaving" text, "description" text, "currently_working" boolean, "job_employment_history_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "job_application_id" uuid NOT NULL, CONSTRAINT "PK_3e1787cf5ef19e3fdf563a5dbda" PRIMARY KEY ("job_employment_history_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_EMPLOYMENT_HISTORIES_DELETED_AT" ON "job"."job_employment_histories"  ("deleted_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" DROP COLUMN "preferred_contact_method"`,
    );
    await queryRunner.query(
      `DROP TYPE "job"."job_applications_preferred_contact_method_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" ADD "semester_credit_hours_earned" numeric`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_educations" ADD "semester_credit_hours_earned" numeric`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" ALTER COLUMN "country_code" DROP DEFAULT`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" ALTER COLUMN "state_code" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" ALTER COLUMN "country_code" DROP DEFAULT`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" ALTER COLUMN "state_code" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" ALTER COLUMN "country_code" DROP DEFAULT`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" ALTER COLUMN "state_code" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TYPE "auth"."contacts_gender_enum" RENAME TO "contacts_gender_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "auth"."contacts_gender_enum" AS ENUM('MALE', 'FEMALE', 'PREFER_NOT_TO_SAY')`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ALTER COLUMN "gender" TYPE "auth"."contacts_gender_enum" USING "gender"::"text"::"auth"."contacts_gender_enum"`,
    );
    await queryRunner.query(`DROP TYPE "auth"."contacts_gender_enum_old"`);
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" DROP CONSTRAINT "FK_7ca7ec61456a370c56cac132c98"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" ALTER COLUMN "country_code" DROP DEFAULT`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" ALTER COLUMN "state_code" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" DROP CONSTRAINT "UQ_7ca7ec61456a370c56cac132c98"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_references" ALTER COLUMN "country_code" DROP DEFAULT`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_references" ALTER COLUMN "state_code" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TYPE "job"."job_applications_gender_enum" RENAME TO "job_applications_gender_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "job"."job_applications_gender_enum" AS ENUM('MALE', 'FEMALE', 'PREFER_NOT_TO_SAY')`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ALTER COLUMN "gender" TYPE "job"."job_applications_gender_enum" USING "gender"::"text"::"job"."job_applications_gender_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE "job"."job_applications_gender_enum_old"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_employment_histories" ADD CONSTRAINT "FK_d651f5b953ae19b043b51e9fa48" FOREIGN KEY ("job_application_id") REFERENCES "job"."job_applications"("job_application_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_employment_histories" ADD CONSTRAINT "FK_a7b613e27b0b59b08232e9f80e5" FOREIGN KEY ("school_id") REFERENCES "school"."schools"("school_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" ADD CONSTRAINT "FK_7ca7ec61456a370c56cac132c98" FOREIGN KEY ("job_application_id") REFERENCES "job"."job_applications"("job_application_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" DROP CONSTRAINT "FK_7ca7ec61456a370c56cac132c98"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_employment_histories" DROP CONSTRAINT "FK_a7b613e27b0b59b08232e9f80e5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_employment_histories" DROP CONSTRAINT "FK_d651f5b953ae19b043b51e9fa48"`,
    );
    await queryRunner.query(
      `CREATE TYPE "job"."job_applications_gender_enum_old" AS ENUM('MALE', 'FEMALE', 'PREFER_NOT_TO_SAY', 'OTHER')`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ALTER COLUMN "gender" TYPE "job"."job_applications_gender_enum_old" USING "gender"::"text"::"job"."job_applications_gender_enum_old"`,
    );
    await queryRunner.query(`DROP TYPE "job"."job_applications_gender_enum"`);
    await queryRunner.query(
      `ALTER TYPE "job"."job_applications_gender_enum_old" RENAME TO "job_applications_gender_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_references" ALTER COLUMN "state_code" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_references" ALTER COLUMN "country_code" SET DEFAULT 'US'`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" ADD CONSTRAINT "UQ_7ca7ec61456a370c56cac132c98" UNIQUE ("job_application_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" ALTER COLUMN "state_code" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" ALTER COLUMN "country_code" SET DEFAULT 'US'`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" ADD CONSTRAINT "FK_7ca7ec61456a370c56cac132c98" FOREIGN KEY ("job_application_id") REFERENCES "job"."job_applications"("job_application_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `CREATE TYPE "auth"."contacts_gender_enum_old" AS ENUM('MALE', 'FEMALE', 'PREFER_NOT_TO_SAY', 'OTHER')`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ALTER COLUMN "gender" TYPE "auth"."contacts_gender_enum_old" USING "gender"::"text"::"auth"."contacts_gender_enum_old"`,
    );
    await queryRunner.query(`DROP TYPE "auth"."contacts_gender_enum"`);
    await queryRunner.query(
      `ALTER TYPE "auth"."contacts_gender_enum_old" RENAME TO "contacts_gender_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" ALTER COLUMN "state_code" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" ALTER COLUMN "country_code" SET DEFAULT 'US'`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" ALTER COLUMN "state_code" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" ALTER COLUMN "country_code" SET DEFAULT 'US'`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" ALTER COLUMN "state_code" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" ALTER COLUMN "country_code" SET DEFAULT 'US'`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_educations" DROP COLUMN "semester_credit_hours_earned"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" DROP COLUMN "semester_credit_hours_earned"`,
    );
    await queryRunner.query(
      `CREATE TYPE "job"."job_applications_preferred_contact_method_enum" AS ENUM('email', 'mobile', 'both')`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ADD "preferred_contact_method" "job"."job_applications_preferred_contact_method_enum" NOT NULL DEFAULT 'both'`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_EMPLOYMENT_HISTORIES_DELETED_AT"`,
    );
    await queryRunner.query(`DROP TABLE "job"."job_employment_histories"`);
  }
}
