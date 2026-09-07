import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddedAddressCodes1788759775457 implements MigrationInterface {
  name = 'AddedAddressCodes1788759775457';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" ADD "country_code" character varying(3) NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" ADD "state_code" character varying(10) NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_references" ADD "country_code" character varying(3) NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_references" ADD "state_code" character varying(10) NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" ADD "country_code" character varying(3) NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" ADD "state_code" character varying(10) NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" ADD "country_code" character varying(3) NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" ADD "state_code" character varying(10) NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" ADD "country_code" character varying(3) NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" ADD "state_code" character varying(10) NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" DROP COLUMN "state_code"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" DROP COLUMN "country_code"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" DROP COLUMN "state_code"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" DROP COLUMN "country_code"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" DROP COLUMN "state_code"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" DROP COLUMN "country_code"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_references" DROP COLUMN "state_code"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_references" DROP COLUMN "country_code"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" DROP COLUMN "state_code"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" DROP COLUMN "country_code"`,
    );
  }
}
