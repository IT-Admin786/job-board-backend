import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddMinMaxToJobProfileScreeningQuestions1796110573369 implements MigrationInterface {
  name = 'AddMinMaxToJobProfileScreeningQuestions1796110573369';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_profile_screening_questions" ADD "min_value" double precision`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_profile_screening_questions" ADD "max_value" double precision`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_profile_screening_questions" DROP COLUMN "max_value"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_profile_screening_questions" DROP COLUMN "min_value"`,
    );
  }
}
