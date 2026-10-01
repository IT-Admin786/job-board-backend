import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobApplicationsAddressContactMethodUpdate1790576502438 implements MigrationInterface {
  name = 'JobApplicationsAddressContactMethodUpdate1790576502438';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "job"."job_applications_preferred_contact_method_enum" AS ENUM('email', 'mobile', 'both')`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ADD "preferred_contact_method" "job"."job_applications_preferred_contact_method_enum" NOT NULL DEFAULT 'both'`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" DROP CONSTRAINT "FK_7ca7ec61456a370c56cac132c98"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" ADD CONSTRAINT "UQ_7ca7ec61456a370c56cac132c98" UNIQUE ("job_application_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" ADD CONSTRAINT "FK_7ca7ec61456a370c56cac132c98" FOREIGN KEY ("job_application_id") REFERENCES "job"."job_applications"("job_application_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" DROP CONSTRAINT "FK_7ca7ec61456a370c56cac132c98"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" DROP CONSTRAINT "UQ_7ca7ec61456a370c56cac132c98"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" ADD CONSTRAINT "FK_7ca7ec61456a370c56cac132c98" FOREIGN KEY ("job_application_id") REFERENCES "job"."job_applications"("job_application_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" DROP COLUMN "preferred_contact_method"`,
    );
    await queryRunner.query(
      `DROP TYPE "job"."job_applications_preferred_contact_method_enum"`,
    );
  }
}
