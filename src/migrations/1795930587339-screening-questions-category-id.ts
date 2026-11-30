import { MigrationInterface, QueryRunner } from 'typeorm';

export class ScreeningQuestionsCategoryId1795930587339 implements MigrationInterface {
  name = 'ScreeningQuestionsCategoryId1795930587339';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."screening_questions" ADD "screening_question_category_id" uuid`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_SCREENING_QUESTIONS_SCREENING_QUESTION_CATEGORY_ID" ON "job"."screening_questions"  ("screening_question_category_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."screening_questions" ADD CONSTRAINT "FK_504c2db6bda45f6d2e0a48ef865" FOREIGN KEY ("screening_question_category_id") REFERENCES "job"."screening_question_categories"("screening_question_category_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."screening_questions" DROP CONSTRAINT "FK_504c2db6bda45f6d2e0a48ef865"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."IDX_SCREENING_QUESTIONS_SCREENING_QUESTION_CATEGORY_ID"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."screening_questions" DROP COLUMN "screening_question_category_id"`,
    );
  }
}
