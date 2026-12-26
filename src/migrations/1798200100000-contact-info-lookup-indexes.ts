import { MigrationInterface, QueryRunner } from 'typeorm';

export class ContactInfoLookupIndexes1798200100000 implements MigrationInterface {
  name = 'ContactInfoLookupIndexes1798200100000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Emails are looked up in any casing. Not unique: existing rows may
    // differ only in casing.
    await queryRunner.query(
      `CREATE INDEX "IDX_ACTIVE_EMAILS_LOWER_EMAIL" ON "auth"."emails" (LOWER("email")) WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_VERIFICATION_TOKENS_CONTACT_PURPOSE" ON "auth"."verification_tokens" ("contact_id", "purpose", "created_at")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "auth"."IDX_VERIFICATION_TOKENS_CONTACT_PURPOSE"`,
    );
    await queryRunner.query(
      `DROP INDEX "auth"."IDX_ACTIVE_EMAILS_LOWER_EMAIL"`,
    );
  }
}
