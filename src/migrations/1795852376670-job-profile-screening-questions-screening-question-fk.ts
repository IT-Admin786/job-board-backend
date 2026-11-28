import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobProfileScreeningQuestionsScreeningQuestionFk1795852376670 implements MigrationInterface {
  name = 'JobProfileScreeningQuestionsScreeningQuestionFk1795852376670';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_profile_screening_questions" ADD CONSTRAINT "FK_e9a7fd023e3a7926e62187fed45" FOREIGN KEY ("screening_question_id") REFERENCES "job"."screening_questions"("screening_question_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_profile_screening_questions" DROP CONSTRAINT "FK_e9a7fd023e3a7926e62187fed45"`,
    );
  }
}
