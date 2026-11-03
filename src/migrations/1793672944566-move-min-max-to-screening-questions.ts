import { MigrationInterface, QueryRunner } from 'typeorm';

export class MoveMinMaxToScreeningQuestions1793672944566 implements MigrationInterface {
  name = 'MoveMinMaxToScreeningQuestions1793672944566';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_ideal_answers" DROP COLUMN "min_value"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_ideal_answers" DROP COLUMN "max_value"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" ADD "min_value" double precision`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" ADD "max_value" double precision`,
    );
    await queryRunner.query(`DROP INDEX "job"."UQ_IDEAL_ANSWER_UNIQUE"`);
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_ideal_answers" ALTER COLUMN "ideal_answer" SET NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "UQ_IDEAL_ANSWER_UNIQUE" ON "job"."job_screening_ideal_answers"  ("job_screening_question_id", "ideal_answer") WHERE deleted_at is null`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "job"."UQ_IDEAL_ANSWER_UNIQUE"`);
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_ideal_answers" ALTER COLUMN "ideal_answer" DROP NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "UQ_IDEAL_ANSWER_UNIQUE" ON "job"."job_screening_ideal_answers" USING btree ("ideal_answer", "job_screening_question_id") WHERE (deleted_at IS NULL)`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" DROP COLUMN "max_value"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" DROP COLUMN "min_value"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_ideal_answers" ADD "max_value" double precision`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_ideal_answers" ADD "min_value" double precision`,
    );
  }
}
