import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobScreeningQuestionRequiredQuestion1793357373002 implements MigrationInterface {
  name = 'JobScreeningQuestionRequiredQuestion1793357373002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" DROP COLUMN "custom_question"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" DROP COLUMN "custom_question_input_type"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" ADD "question" character varying(255) NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" ADD "question_input_type" character varying(255) NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" DROP COLUMN "question_input_type"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" DROP COLUMN "question"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" ADD "custom_question_input_type" character varying(255)`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" ADD "custom_question" character varying(255)`,
    );
  }
}
