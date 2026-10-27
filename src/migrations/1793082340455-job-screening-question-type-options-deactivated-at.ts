import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobScreeningQuestionTypeOptionsDeactivatedAt1793082340455 implements MigrationInterface {
  name = 'JobScreeningQuestionTypeOptionsDeactivatedAt1793082340455';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_options" ADD "deactivated_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_SCREENING_QUESTION_OPTIONS_DEACTIVATED_AT" ON "job"."job_screening_question_options"  ("deactivated_at") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_SCREENING_QUESTION_OPTIONS_DEACTIVATED_AT"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_options" DROP COLUMN "deactivated_at"`,
    );
  }
}
