import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobScreeningQuestionTemplates1794321118685 implements MigrationInterface {
  name = 'JobScreeningQuestionTemplates1794321118685';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "job"."job_screening_question_templates_question_input_type_enum" AS ENUM('boolean', 'date', 'numeric', 'radio', 'checkbox')`,
    );
    await queryRunner.query(
      `CREATE TABLE "job"."job_screening_question_templates" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "question" character varying(255) NOT NULL, "question_input_type" "job"."job_screening_question_templates_question_input_type_enum" NOT NULL, "deal_breaker" boolean NOT NULL DEFAULT false, "is_required" boolean NOT NULL DEFAULT false, "job_screening_question_template_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "job_profile_id" uuid NOT NULL, "job_screening_question_type_id" uuid, CONSTRAINT "PK_7cb5716cc093a4f9e330a92e384" PRIMARY KEY ("job_screening_question_template_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_SCREENING_QUESTION_TEMPLATES_DELETED_AT" ON "job"."job_screening_question_templates"  ("deleted_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_templates" ADD CONSTRAINT "FK_1dd37b1879cff5305462d0b0671" FOREIGN KEY ("job_profile_id") REFERENCES "job"."job_profiles"("job_profile_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_templates" ADD CONSTRAINT "FK_ed62ee9c648561020b5e5feb7ba" FOREIGN KEY ("job_screening_question_type_id") REFERENCES "job"."job_screening_question_types"("job_screening_question_type_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_templates" DROP CONSTRAINT "FK_ed62ee9c648561020b5e5feb7ba"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_templates" DROP CONSTRAINT "FK_1dd37b1879cff5305462d0b0671"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_SCREENING_QUESTION_TEMPLATES_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP TABLE "job"."job_screening_question_templates"`,
    );
    await queryRunner.query(
      `DROP TYPE "job"."job_screening_question_templates_question_input_type_enum"`,
    );
  }
}
