import { MigrationInterface, QueryRunner } from 'typeorm';

export class ContactDndAndPrimaryEmailsMobiles1793863619102 implements MigrationInterface {
  name = 'ContactDndAndPrimaryEmailsMobiles1793863619102';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD "dnd_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."emails" ADD "is_primary" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."mobile_numbers" ADD "is_primary" boolean NOT NULL DEFAULT false`,
    );

    // Backfill one primary per contact, the same way pickPrimaries() does
    // with no primary yet: the most recently verified row, else the oldest.
    await queryRunner.query(
      `UPDATE "auth"."emails" SET "is_primary" = true WHERE "email_id" IN (
        SELECT DISTINCT ON ("contact_id") "email_id" FROM "auth"."emails"
        WHERE "deleted_at" IS NULL
        ORDER BY "contact_id", "verified_at" DESC NULLS LAST, "created_at" ASC, "email_id" ASC
      )`,
    );
    await queryRunner.query(
      `UPDATE "auth"."mobile_numbers" SET "is_primary" = true WHERE "mobile_id" IN (
        SELECT DISTINCT ON ("contact_id") "mobile_id" FROM "auth"."mobile_numbers"
        WHERE "deleted_at" IS NULL
        ORDER BY "contact_id", "verified_at" DESC NULLS LAST, "created_at" ASC, "mobile_id" ASC
      )`,
    );

    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_ACTIVE_EMAILS_PRIMARY_CONTACT" ON "auth"."emails" ("contact_id") WHERE "is_primary" AND "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_ACTIVE_MOBILE_NUMBERS_PRIMARY_CONTACT" ON "auth"."mobile_numbers" ("contact_id") WHERE "is_primary" AND "deleted_at" IS NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "auth"."UQ_ACTIVE_MOBILE_NUMBERS_PRIMARY_CONTACT"`,
    );
    await queryRunner.query(
      `DROP INDEX "auth"."UQ_ACTIVE_EMAILS_PRIMARY_CONTACT"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."mobile_numbers" DROP COLUMN "is_primary"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."emails" DROP COLUMN "is_primary"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP COLUMN "dnd_at"`,
    );
  }
}
