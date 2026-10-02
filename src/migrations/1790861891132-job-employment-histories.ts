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
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_employment_histories" DROP CONSTRAINT "FK_a7b613e27b0b59b08232e9f80e5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_employment_histories" DROP CONSTRAINT "FK_d651f5b953ae19b043b51e9fa48"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_EMPLOYMENT_HISTORIES_DELETED_AT"`,
    );
    await queryRunner.query(`DROP TABLE "job"."job_employment_histories"`);
  }
}
