import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedLocationAllowedCountryCodes1792100000000 implements MigrationInterface {
  name = 'SeedLocationAllowedCountryCodes1792100000000';

  // Skips the insert if the key already exists in any state (active, deactivated
  // or soft-deleted), so an existing admin-managed value is never overwritten.
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `INSERT INTO "common"."system_configs" ("config_key", "config_value", "input_type", "is_system_defined")
       SELECT 'LOCATION_ALLOWED_COUNTRY_CODES', 'us,ca,mx', 'string', true
       WHERE NOT EXISTS (SELECT 1 FROM "common"."system_configs" WHERE "config_key" = 'LOCATION_ALLOWED_COUNTRY_CODES')`,
    );
  }

  // Only removes the row if it still looks exactly like the seeded one, so a
  // pre-existing or admin-modified config survives a rollback.
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "common"."system_configs" WHERE "config_key" = 'LOCATION_ALLOWED_COUNTRY_CODES' AND "is_system_defined" = true AND "config_value" = 'us,ca,mx'`,
    );
  }
}
