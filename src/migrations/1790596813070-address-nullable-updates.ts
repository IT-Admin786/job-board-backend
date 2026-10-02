import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddressNullableUpdates1790596813070 implements MigrationInterface {
  name = 'AddressNullableUpdates1790596813070';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" ALTER COLUMN "country_code" SET DEFAULT 'US'`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" ALTER COLUMN "state_code" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" ALTER COLUMN "country_code" SET DEFAULT 'US'`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" ALTER COLUMN "state_code" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" ALTER COLUMN "country_code" SET DEFAULT 'US'`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" ALTER COLUMN "state_code" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_references" ALTER COLUMN "country_code" SET DEFAULT 'US'`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_references" ALTER COLUMN "state_code" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" ALTER COLUMN "country_code" SET DEFAULT 'US'`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" ALTER COLUMN "state_code" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" ALTER COLUMN "state_code" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" ALTER COLUMN "country_code" DROP DEFAULT`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_references" ALTER COLUMN "state_code" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_references" ALTER COLUMN "country_code" DROP DEFAULT`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" ALTER COLUMN "state_code" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" ALTER COLUMN "country_code" DROP DEFAULT`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" ALTER COLUMN "state_code" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" ALTER COLUMN "country_code" DROP DEFAULT`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" ALTER COLUMN "state_code" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" ALTER COLUMN "country_code" DROP DEFAULT`,
    );
  }
}
