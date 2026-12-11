import { MigrationInterface, QueryRunner } from 'typeorm';

export class ContactsPreferredContactMethod1796990000000 implements MigrationInterface {
  name = 'ContactsPreferredContactMethod1796990000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "auth"."contacts_preferred_contact_method_enum" AS ENUM('email', 'mobile', 'both')`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD "preferred_contact_method" "auth"."contacts_preferred_contact_method_enum"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP COLUMN "preferred_contact_method"`,
    );
    await queryRunner.query(
      `DROP TYPE "auth"."contacts_preferred_contact_method_enum"`,
    );
  }
}
