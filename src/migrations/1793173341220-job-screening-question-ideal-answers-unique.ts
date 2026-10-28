import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobScreeningQuestionIdealAnswersUnique1793173341220 implements MigrationInterface {
  name = 'JobScreeningQuestionIdealAnswersUnique1793173341220';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE INDEX "UQ_IDEAL_ANSWER_UNIQUE" ON "job"."job_screening_ideal_answers"  ("job_screening_question_id", "ideal_answer") WHERE deleted_at is null`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "job"."UQ_IDEAL_ANSWER_UNIQUE"`);
  }
}
