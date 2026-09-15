import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobProfileDeactivatedAtAndJobBenefitTemplates1789191288267 implements MigrationInterface {
  name = 'JobProfileDeactivatedAtAndJobBenefitTemplates1789191288267';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_profiles" ADD "deactivated_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_benefit_templates" ADD "name" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_benefit_templates" ADD CONSTRAINT "UQ_6a2c7b65647b27e1b2d807f0a58" UNIQUE ("name")`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_benefit_templates" ADD "deactivated_at" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_benefit_templates" DROP COLUMN "deactivated_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_benefit_templates" DROP CONSTRAINT "UQ_6a2c7b65647b27e1b2d807f0a58"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_benefit_templates" DROP COLUMN "name"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_profiles" DROP COLUMN "deactivated_at"`,
    );
  }
}
