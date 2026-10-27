import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobScreeningQuestionTypeOptionsUnique1793082675925 implements MigrationInterface {
  name = 'JobScreeningQuestionTypeOptionsUnique1793082675925';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE INDEX "UQ_JOB_SCREENING_QUESTION_TYPE_OPTIONS" ON "job"."job_screening_question_type_options"  ("job_screening_question_type_id", "job_screening_question_option_id") WHERE deleted_at IS NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "job"."UQ_JOB_SCREENING_QUESTION_TYPE_OPTIONS"`,
    );
  }
}
