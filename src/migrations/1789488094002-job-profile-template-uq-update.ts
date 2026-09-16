import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobProfileTemplateUqUpdate1789488094002 implements MigrationInterface {
  name = 'JobProfileTemplateUqUpdate1789488094002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_profile_templates" DROP CONSTRAINT "IDX_JOB_PROFILE_TEMPLATES_UNIQUE_NAME"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_benefit_templates" DROP CONSTRAINT "UQ_6a2c7b65647b27e1b2d807f0a58"`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_JOB_PROFILE_TEMPLATES_UNIQUE_NAME" ON "job"."job_profile_templates"  ("job_profile_id", "name", "type") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_JOB_BENEFIT_TEMPLATES_UNIQUE_NAME" ON "job"."job_benefit_templates"  ("name") WHERE "deleted_at" IS NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "job"."UQ_JOB_BENEFIT_TEMPLATES_UNIQUE_NAME"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."UQ_JOB_PROFILE_TEMPLATES_UNIQUE_NAME"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_benefit_templates" ADD CONSTRAINT "UQ_6a2c7b65647b27e1b2d807f0a58" UNIQUE ("name")`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_profile_templates" ADD CONSTRAINT "IDX_JOB_PROFILE_TEMPLATES_UNIQUE_NAME" UNIQUE ("job_profile_id", "type", "name")`,
    );
  }
}
