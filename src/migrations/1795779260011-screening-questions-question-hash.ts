import { MigrationInterface, QueryRunner } from 'typeorm';

export class ScreeningQuestionsQuestionHash1795779260011 implements MigrationInterface {
  name = 'ScreeningQuestionsQuestionHash1795779260011';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "job"."UQ_SCREENING_QUESTION_OPTIONS"`);
    await queryRunner.query(
      `ALTER TABLE "job"."screening_questions" ADD "question_hash" character varying(64) NOT NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_SCREENING_QUESTION_OPTIONS" ON "job"."screening_question_options"  ("screening_question_id", "value") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_SCREENING_QUESTIONS_QUESTION_HASH" ON "job"."screening_questions"  ("question_hash") WHERE "deleted_at" IS NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "job"."UQ_SCREENING_QUESTIONS_QUESTION_HASH"`,
    );
    await queryRunner.query(`DROP INDEX "job"."UQ_SCREENING_QUESTION_OPTIONS"`);
    await queryRunner.query(
      `ALTER TABLE "job"."screening_questions" DROP COLUMN "question_hash"`,
    );
    await queryRunner.query(
      `CREATE INDEX "UQ_SCREENING_QUESTION_OPTIONS" ON "job"."screening_question_options" USING btree ("screening_question_id", "value") WHERE (deleted_at IS NULL)`,
    );
  }
}
