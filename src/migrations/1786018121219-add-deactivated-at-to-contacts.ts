import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDeactivatedAtToContacts1786018121219 implements MigrationInterface {
  name = 'AddDeactivatedAtToContacts1786018121219';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD "deactivated_at" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP COLUMN "deactivated_at"`,
    );
  }
}
