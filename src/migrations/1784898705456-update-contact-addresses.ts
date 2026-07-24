import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateContactAddresses1784898705456 implements MigrationInterface {
  name = 'UpdateContactAddresses1784898705456';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" DROP COLUMN "contact_person"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" DROP COLUMN "contact_phone"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" ADD "contact_phone" character varying(20)`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" ADD "contact_person" character varying(100)`,
    );
  }
}
