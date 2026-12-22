import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobApplicationScreeningAnswersUnique1797936212883 implements MigrationInterface {
  name = 'JobApplicationScreeningAnswersUnique1797936212883';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_JOB_APPLICATION_QUESTION_ANSWERS" ON "job"."job_application_question_answers"  ("job_application_id", "job_screening_question_id") WHERE deleted_at IS NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "job"."UQ_JOB_APPLICATION_QUESTION_ANSWERS"`,
    );
  }
}
