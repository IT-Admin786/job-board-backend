import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobProfileTemplateNameAndUnique1789478479778 implements MigrationInterface {
  name = 'JobProfileTemplateNameAndUnique1789478479778';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_profile_templates" ADD "name" character varying(255) NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_profile_templates" ADD CONSTRAINT "IDX_JOB_PROFILE_TEMPLATES_UNIQUE_NAME" UNIQUE ("job_profile_id", "name", "type")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_profile_templates" DROP CONSTRAINT "IDX_JOB_PROFILE_TEMPLATES_UNIQUE_NAME"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_profile_templates" DROP COLUMN "name"`,
    );
  }
}
