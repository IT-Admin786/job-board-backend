import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedAuthLinkExpiryConfigs1795422062988 implements MigrationInterface {
  name = 'SeedAuthLinkExpiryConfigs1795422062988';

  // Expiry times of the candidate email verification and password reset
  // links, in minutes. They used to be constants in the code (24 hours and
  // 1 hour), so the seeded values keep the same behaviour.
  // Skips a key that already exists in any state (active, deactivated or
  // soft-deleted), so an existing admin-managed value is never overwritten.
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `INSERT INTO "common"."system_configs" ("config_key", "config_value", "input_type", "is_system_defined", "description")
       SELECT 'EMAIL_VERIFICATION_LINK_EXPIRY', '1440', 'number', true, 'Minutes a candidate email verification link stays valid'
       WHERE NOT EXISTS (SELECT 1 FROM "common"."system_configs" WHERE "config_key" = 'EMAIL_VERIFICATION_LINK_EXPIRY')`,
    );
    await queryRunner.query(
      `INSERT INTO "common"."system_configs" ("config_key", "config_value", "input_type", "is_system_defined", "description")
       SELECT 'PASSWORD_RESET_LINK_EXPIRY', '60', 'number', true, 'Minutes a candidate password reset link stays valid'
       WHERE NOT EXISTS (SELECT 1 FROM "common"."system_configs" WHERE "config_key" = 'PASSWORD_RESET_LINK_EXPIRY')`,
    );
  }

  // Only removes a row if it still looks exactly like the seeded one, so a
  // pre-existing or admin-modified config survives a rollback.
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "common"."system_configs" WHERE "config_key" = 'PASSWORD_RESET_LINK_EXPIRY' AND "is_system_defined" = true AND "config_value" = '60'`,
    );
    await queryRunner.query(
      `DELETE FROM "common"."system_configs" WHERE "config_key" = 'EMAIL_VERIFICATION_LINK_EXPIRY' AND "is_system_defined" = true AND "config_value" = '1440'`,
    );
  }
}
