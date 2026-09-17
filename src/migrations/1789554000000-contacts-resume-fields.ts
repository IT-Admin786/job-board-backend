import { MigrationInterface, QueryRunner } from 'typeorm';

export class ContactsResumeFields1789554000000 implements MigrationInterface {
  name = 'ContactsResumeFields1789554000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Resume-parsed candidate fields with nowhere to land on Contact today:
    // linkedin_url mirrors job_applications.linkedin_url; city/state/
    // country/postal_code are flat here for the same reason
    // job_applications' own copies are flat rather than going through
    // ContactAddressEntity — that table requires a curated state_code/
    // zip_code/label this free-text parser output can't reliably supply.
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD "linkedin_url" text`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD "city" character varying(100)`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD "state" character varying(100)`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD "country" character varying(100)`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD "postal_code" character varying(20)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP COLUMN "postal_code"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP COLUMN "country"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP COLUMN "state"`,
    );
    await queryRunner.query(`ALTER TABLE "auth"."contacts" DROP COLUMN "city"`);
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP COLUMN "linkedin_url"`,
    );
  }
}
