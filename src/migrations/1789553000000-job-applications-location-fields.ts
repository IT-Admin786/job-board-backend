import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobApplicationsLocationFields1789553000000 implements MigrationInterface {
  name = 'JobApplicationsLocationFields1789553000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Affinda's parsed person.location (city/state/country/postalCode) was
    // being silently discarded — there was nowhere to persist it. Added
    // flat and nullable, same pattern as email/primary_mobile/linkedin_url:
    // JobApplicationAddressEntity requires a curated state_code/zip_code/
    // label this free-text parser output can't reliably supply.
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ADD "city" character varying(100)`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ADD "state" character varying(100)`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ADD "country" character varying(100)`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ADD "postal_code" character varying(20)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" DROP COLUMN "postal_code"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" DROP COLUMN "country"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" DROP COLUMN "state"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" DROP COLUMN "city"`,
    );
  }
}
