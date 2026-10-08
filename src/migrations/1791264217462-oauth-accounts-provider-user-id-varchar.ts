import { MigrationInterface, QueryRunner } from 'typeorm';

export class OauthAccountsProviderUserIdVarchar1791264217462 implements MigrationInterface {
  name = 'OauthAccountsProviderUserIdVarchar1791264217462';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "auth"."UQ_OAUTH_ACCOUNTS_PROVIDER_USER_ID"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."oauth-accounts" ALTER COLUMN "provider_user_id" TYPE character varying(255) USING "provider_user_id"::text`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_OAUTH_ACCOUNTS_PROVIDER_PROVIDER_USER_ID" ON "auth"."oauth-accounts" ("provider", "provider_user_id") WHERE "deleted_at" IS NULL`,
    );
  }

  // Fails (rather than silently dropping rows) if any provider_user_id is
  // not a valid uuid — e.g. once real Google accounts have been linked.
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "auth"."UQ_OAUTH_ACCOUNTS_PROVIDER_PROVIDER_USER_ID"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."oauth-accounts" ALTER COLUMN "provider_user_id" TYPE uuid USING "provider_user_id"::uuid`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_OAUTH_ACCOUNTS_PROVIDER_USER_ID" ON "auth"."oauth-accounts" ("provider_user_id") WHERE "deleted_at" IS NULL`,
    );
  }
}
