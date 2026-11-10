import { MigrationInterface, QueryRunner } from 'typeorm';

export class TemplateDescription1794306737528 implements MigrationInterface {
  name = 'TemplateDescription1794306737528';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_profile_templates" ADD "description" character varying(255)`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_benefit_templates" ADD "description" character varying(255)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_benefit_templates" DROP COLUMN "description"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_profile_templates" DROP COLUMN "description"`,
    );
  }
}
