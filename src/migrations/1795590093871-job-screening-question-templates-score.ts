import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobScreeningQuestionTemplatesScore1795590093871 implements MigrationInterface {
  name = 'JobScreeningQuestionTemplatesScore1795590093871';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_templates" ADD "score" integer NOT NULL DEFAULT '0'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_templates" DROP COLUMN "score"`,
    );
  }
}
