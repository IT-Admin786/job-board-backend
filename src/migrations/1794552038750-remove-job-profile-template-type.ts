import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveJobProfileTemplateType1794552038750 implements MigrationInterface {
  name = 'RemoveJobProfileTemplateType1794552038750';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "job"."UQ_JOB_PROFILE_TEMPLATES_UNIQUE_NAME"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_profile_templates" DROP COLUMN "type"`,
    );
    await queryRunner.query(
      `DROP TYPE "job"."job_profile_templates_type_enum"`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_JOB_PROFILE_TEMPLATES_UNIQUE_NAME" ON "job"."job_profile_templates"  ("job_profile_id", "name") WHERE "deleted_at" IS NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "job"."UQ_JOB_PROFILE_TEMPLATES_UNIQUE_NAME"`,
    );
    await queryRunner.query(
      `CREATE TYPE "job"."job_profile_templates_type_enum" AS ENUM('description', 'responsibilities', 'requirements', 'preferred_qualifications')`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_profile_templates" ADD "type" "job"."job_profile_templates_type_enum" NOT NULL DEFAULT 'description'`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_profile_templates" ALTER COLUMN "type" DROP DEFAULT`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_JOB_PROFILE_TEMPLATES_UNIQUE_NAME" ON "job"."job_profile_templates" USING btree ("job_profile_id", "name", "type") WHERE (deleted_at IS NULL)`,
    );
  }
}
