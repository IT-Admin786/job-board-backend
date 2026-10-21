import { MigrationInterface, QueryRunner } from 'typeorm';

export class EmployerLoginOtp1792500000000 implements MigrationInterface {
  name = 'EmployerLoginOtp1792500000000';

  // The config insert is skipped if the key already exists in any state
  // (active, deactivated or soft-deleted), so an existing admin-managed value
  // is never overwritten.
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "auth"."verification_tokens_purpose_enum" ADD VALUE 'employer_login'`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."verification_tokens" ADD "failed_attempts" integer NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `INSERT INTO "common"."system_configs" ("config_key", "config_value", "input_type", "is_system_defined")
       SELECT 'VERIFICATION_OTP_EXPIRY', '10', 'number', true
       WHERE NOT EXISTS (SELECT 1 FROM "common"."system_configs" WHERE "config_key" = 'VERIFICATION_OTP_EXPIRY')`,
    );
  }

  // Only removes the config row if it still looks exactly like the seeded
  // one, so a pre-existing or admin-modified config survives a rollback.
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "common"."system_configs" WHERE "config_key" = 'VERIFICATION_OTP_EXPIRY' AND "is_system_defined" = true AND "config_value" = '10'`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."verification_tokens" DROP COLUMN "failed_attempts"`,
    );
    await queryRunner.query(
      `DELETE FROM "auth"."verification_tokens" WHERE "purpose" = 'employer_login'`,
    );
    await queryRunner.query(
      `CREATE TYPE "auth"."verification_tokens_purpose_enum_old" AS ENUM('email_verification', 'mobile_verification', 'password_reset')`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."verification_tokens" ALTER COLUMN "purpose" TYPE "auth"."verification_tokens_purpose_enum_old" USING "purpose"::"text"::"auth"."verification_tokens_purpose_enum_old"`,
    );
    await queryRunner.query(
      `DROP TYPE "auth"."verification_tokens_purpose_enum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "auth"."verification_tokens_purpose_enum_old" RENAME TO "verification_tokens_purpose_enum"`,
    );
  }
}
