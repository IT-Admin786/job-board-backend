import { MigrationInterface, QueryRunner } from 'typeorm';

export class ContactSchoolnameUpdate1792155243870 implements MigrationInterface {
  name = 'ContactSchoolnameUpdate1792155243870';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP COLUMN "unverified_school_name"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD "unverified_school_name" character varying(255)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP COLUMN "unverified_school_name"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD "unverified_school_name" uuid`,
    );
  }
}
