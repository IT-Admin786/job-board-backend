import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobApplicationQuestionAnswers1794830675095 implements MigrationInterface {
  name = 'JobApplicationQuestionAnswers1794830675095';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "job"."job_application_question_answers" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "job_application_question_answer_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "job_application_id" uuid NOT NULL, "job_screening_question_id" uuid NOT NULL, "answer_label" character varying(255) NOT NULL, "answer_value" character varying(255) NOT NULL, "is_ideal" boolean NOT NULL DEFAULT false, CONSTRAINT "PK_862b6198e7a249858328cbe9148" PRIMARY KEY ("job_application_question_answer_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_APPLICATION_QUESTION_ANSWERS_DELETED_AT" ON "job"."job_application_question_answers"  ("deleted_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_question_answers" ADD CONSTRAINT "FK_c20cb27ea0ef11a06c237de0ea6" FOREIGN KEY ("job_application_id") REFERENCES "job"."job_applications"("job_application_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_question_answers" ADD CONSTRAINT "FK_4fe7d848d28e11f80ae932e179d" FOREIGN KEY ("job_screening_question_id") REFERENCES "job"."job_screening_questions"("job_screening_question_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_question_answers" DROP CONSTRAINT "FK_4fe7d848d28e11f80ae932e179d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_question_answers" DROP CONSTRAINT "FK_c20cb27ea0ef11a06c237de0ea6"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_APPLICATION_QUESTION_ANSWERS_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP TABLE "job"."job_application_question_answers"`,
    );
  }
}
