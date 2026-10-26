import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobScreeningQuestionTypesAddDeactivatedAt1792900000000 implements MigrationInterface {
  name = 'JobScreeningQuestionTypesAddDeactivatedAt1792900000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_types" ADD "deactivated_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_SCREENING_QUESTION_TYPES_DEACTIVATED_AT" ON "job"."job_screening_question_types" ("deactivated_at") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_SCREENING_QUESTION_TYPES_DEACTIVATED_AT"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_types" DROP COLUMN "deactivated_at"`,
    );
  }
}
