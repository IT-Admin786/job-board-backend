import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobOptionsAndJobIdealAnswers1794572085281 implements MigrationInterface {
  name = 'JobOptionsAndJobIdealAnswers1794572085281';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "job"."job_screening_question_option_templates" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "value" character varying(255) NOT NULL, "label" character varying(255) NOT NULL, "job_screening_question_option_template_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "job_screening_question_template_id" uuid NOT NULL, CONSTRAINT "PK_ebe648de515047b13d1ca2fdb6d" PRIMARY KEY ("job_screening_question_option_template_id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_JOB_SCREENING_QUESTION_OPTION_TEMPLATES" ON "job"."job_screening_question_option_templates"  ("job_screening_question_template_id", "value") WHERE deleted_at IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_SCREENING_QUESTION_OPTION_TEMPLATES_DELETED_AT" ON "job"."job_screening_question_option_templates"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "job"."job_screening_template_ideal_answers" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "ideal_answer" character varying(255) NOT NULL, "job_screening_template_ideal_answer_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "job_screening_question_template_id" uuid NOT NULL, CONSTRAINT "PK_77127ed317fe2b93b94b3fb311b" PRIMARY KEY ("job_screening_template_ideal_answer_id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_JOB_SCREENING_TEMPLATE_IDEAL_ANSWERS" ON "job"."job_screening_template_ideal_answers"  ("job_screening_question_template_id", "ideal_answer") WHERE deleted_at IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_SCREENING_TEMPLATE_IDEAL_ANSWERS_DELETED_AT" ON "job"."job_screening_template_ideal_answers"  ("deleted_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_option_templates" ADD CONSTRAINT "FK_95376d7c70dd4cce8f084f73fc4" FOREIGN KEY ("job_screening_question_template_id") REFERENCES "job"."job_screening_question_templates"("job_screening_question_template_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_template_ideal_answers" ADD CONSTRAINT "FK_6880e415363ccad939020944d1b" FOREIGN KEY ("job_screening_question_template_id") REFERENCES "job"."job_screening_question_templates"("job_screening_question_template_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_template_ideal_answers" DROP CONSTRAINT "FK_6880e415363ccad939020944d1b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_option_templates" DROP CONSTRAINT "FK_95376d7c70dd4cce8f084f73fc4"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_SCREENING_TEMPLATE_IDEAL_ANSWERS_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."UQ_JOB_SCREENING_TEMPLATE_IDEAL_ANSWERS"`,
    );
    await queryRunner.query(
      `DROP TABLE "job"."job_screening_template_ideal_answers"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_SCREENING_QUESTION_OPTION_TEMPLATES_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."UQ_JOB_SCREENING_QUESTION_OPTION_TEMPLATES"`,
    );
    await queryRunner.query(
      `DROP TABLE "job"."job_screening_question_option_templates"`,
    );
  }
}
