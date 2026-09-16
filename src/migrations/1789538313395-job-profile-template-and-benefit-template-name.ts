import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobProfileTemplateAndBenefitTemplateName1789538313395 implements MigrationInterface {
  name = 'JobProfileTemplateAndBenefitTemplateName1789538313395';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "job"."UQ_JOB_PROFILE_TEMPLATES_UNIQUE_NAME"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_profile_templates" DROP COLUMN "name"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_profile_templates" ADD "name" character varying(100) NOT NULL`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."UQ_JOB_BENEFIT_TEMPLATES_UNIQUE_NAME"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_benefit_templates" DROP COLUMN "name"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_benefit_templates" ADD "name" character varying(100) NOT NULL`,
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
      `ALTER TABLE "job"."job_benefit_templates" DROP COLUMN "name"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_benefit_templates" ADD "name" character varying NOT NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_JOB_BENEFIT_TEMPLATES_UNIQUE_NAME" ON "job"."job_benefit_templates" USING btree ("name") WHERE (deleted_at IS NULL)`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_profile_templates" DROP COLUMN "name"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_profile_templates" ADD "name" character varying(255) NOT NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_JOB_PROFILE_TEMPLATES_UNIQUE_NAME" ON "job"."job_profile_templates" USING btree ("job_profile_id", "name", "type") WHERE (deleted_at IS NULL)`,
    );
  }
}
