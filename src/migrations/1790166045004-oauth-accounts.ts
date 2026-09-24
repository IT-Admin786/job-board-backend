import { MigrationInterface, QueryRunner } from 'typeorm';

export class OauthAccounts1790166045004 implements MigrationInterface {
  name = 'OauthAccounts1790166045004';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "auth"."oauth-accounts_provider_enum" AS ENUM('google', 'linkedin', 'facebook', 'other')`,
    );
    await queryRunner.query(
      `CREATE TABLE "auth"."oauth-accounts" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "oauth_account_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "contact_id" uuid NOT NULL, "provider" "auth"."oauth-accounts_provider_enum" NOT NULL, "provider_user_id" uuid NOT NULL, CONSTRAINT "PK_e89246aea5a98aedab0dd1a2346" PRIMARY KEY ("oauth_account_id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_OAUTH_ACCOUNTS_PROVIDER_USER_ID" ON "auth"."oauth-accounts"  ("provider_user_id") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_OAUTH_ACCOUNTS_DELETED_AT" ON "auth"."oauth-accounts"  ("deleted_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."oauth-accounts" ADD CONSTRAINT "FK_6f789a0250504ea5f5d63eafb94" FOREIGN KEY ("contact_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."oauth-accounts" DROP CONSTRAINT "FK_6f789a0250504ea5f5d63eafb94"`,
    );
    await queryRunner.query(
      `DROP INDEX "auth"."IDX_OAUTH_ACCOUNTS_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "auth"."UQ_OAUTH_ACCOUNTS_PROVIDER_USER_ID"`,
    );
    await queryRunner.query(`DROP TABLE "auth"."oauth-accounts"`);
    await queryRunner.query(`DROP TYPE "auth"."oauth-accounts_provider_enum"`);
  }
}
