import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobApplicationScreeningAnswersUnique1797945314852 implements MigrationInterface {
  name = 'JobApplicationScreeningAnswersUnique1797945314852';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_question_answers" ADD "allows_multiple_answers" boolean NOT NULL DEFAULT false`,
    );
    // Answers to checkbox questions, the only type taking one answer per
    // checked option.
    await queryRunner.query(
      `UPDATE "job"."job_application_question_answers" "answer" SET "allows_multiple_answers" = true FROM "job"."job_screening_questions" "question" WHERE "question"."job_screening_question_id" = "answer"."job_screening_question_id" AND "question"."question_input_type" = 'checkbox'`,
    );
    // Live answers the indexes below would reject: a second answer to a
    // single-answer question, or the same option checked twice (the
    // former read-then-insert check let concurrent requests save both).
    // The earliest is kept and the rest soft-deleted. Distinct checkbox
    // options are kept, as they're partitioned by value.
    await queryRunner.query(
      `UPDATE "job"."job_application_question_answers" "answer" SET "deleted_at" = now() FROM (SELECT "job_application_question_answer_id", row_number() OVER (PARTITION BY "job_application_id", "job_screening_question_id", CASE WHEN "allows_multiple_answers" THEN "answer_value" END ORDER BY "created_at", "job_application_question_answer_id") AS "position" FROM "job"."job_application_question_answers" WHERE "deleted_at" IS NULL) "ranked" WHERE "ranked"."job_application_question_answer_id" = "answer"."job_application_question_answer_id" AND "ranked"."position" > 1`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_JOB_APPLICATION_QUESTION_ANSWERS_VALUE" ON "job"."job_application_question_answers"  ("job_application_id", "job_screening_question_id", "answer_value") WHERE "deleted_at" IS NULL AND "allows_multiple_answers"`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_JOB_APPLICATION_QUESTION_ANSWERS" ON "job"."job_application_question_answers"  ("job_application_id", "job_screening_question_id") WHERE "deleted_at" IS NULL AND NOT "allows_multiple_answers"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "job"."UQ_JOB_APPLICATION_QUESTION_ANSWERS"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."UQ_JOB_APPLICATION_QUESTION_ANSWERS_VALUE"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_question_answers" DROP COLUMN "allows_multiple_answers"`,
    );
  }
}
