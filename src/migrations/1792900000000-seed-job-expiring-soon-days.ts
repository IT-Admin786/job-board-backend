import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedJobExpiringSoonDays1792900000000 implements MigrationInterface {
  name = 'SeedJobExpiringSoonDays1792900000000';

  // Skips the insert if the key already exists in any state (active, deactivated
  // or soft-deleted), so an existing admin-managed value is never overwritten.
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `INSERT INTO "common"."system_configs" ("config_key", "config_value", "input_type", "is_system_defined", "description")
       SELECT 'JOB_EXPIRING_SOON_DAYS', '7', 'number', true, 'Number of days before expiry at which an active job counts as expiring soon on the employer dashboard'
       WHERE NOT EXISTS (SELECT 1 FROM "common"."system_configs" WHERE "config_key" = 'JOB_EXPIRING_SOON_DAYS')`,
    );
  }

  // Only removes the row if it still looks exactly like the seeded one, so a
  // pre-existing or admin-modified config survives a rollback.
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "common"."system_configs" WHERE "config_key" = 'JOB_EXPIRING_SOON_DAYS' AND "is_system_defined" = true AND "config_value" = '7'`,
    );
  }
}
