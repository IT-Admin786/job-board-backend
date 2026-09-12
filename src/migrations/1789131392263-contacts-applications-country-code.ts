import { MigrationInterface, QueryRunner } from 'typeorm';

export class ContactsApplicationsCountryCode1789131392263 implements MigrationInterface {
  name = 'ContactsApplicationsCountryCode1789131392263';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP COLUMN "mobile_country_code"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP COLUMN "alternate_mobile_country_code"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP COLUMN "work_mobile_country_code"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" DROP COLUMN "primary_mobile_country_code"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" DROP COLUMN "alternate_mobile_country_code"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ADD "alternate_mobile_country_code" character varying(10)`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ADD "primary_mobile_country_code" character varying(10) NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD "work_mobile_country_code" character varying(10)`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD "alternate_mobile_country_code" character varying(10)`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD "mobile_country_code" character varying(10) NOT NULL`,
    );
  }
}
