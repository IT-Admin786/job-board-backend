import { MigrationInterface, QueryRunner } from 'typeorm';

export class ContactInfoOtp1798200000000 implements MigrationInterface {
  name = 'ContactInfoOtp1798200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "auth"."verification_tokens_purpose_enum" ADD VALUE 'contact_email_otp'`,
    );
    await queryRunner.query(
      `ALTER TYPE "common"."notifications_type_enum" ADD VALUE 'contact_info_otp'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "common"."notifications_type_enum_old" AS ENUM('job_application_received', 'job_application_confirmation', 'job_application_status_changed', 'contact_email_verification', 'login_otp', 'contact_password_reset')`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."notifications" ALTER COLUMN "type" TYPE "common"."notifications_type_enum_old" USING "type"::"text"::"common"."notifications_type_enum_old"`,
    );
    await queryRunner.query(`DROP TYPE "common"."notifications_type_enum"`);
    await queryRunner.query(
      `ALTER TYPE "common"."notifications_type_enum_old" RENAME TO "notifications_type_enum"`,
    );
    // The codes are short-lived and the old enum can't hold their purpose.
    await queryRunner.query(
      `DELETE FROM "auth"."verification_tokens" WHERE "purpose" = 'contact_email_otp'`,
    );
    await queryRunner.query(
      `CREATE TYPE "auth"."verification_tokens_purpose_enum_old" AS ENUM('email_verification', 'mobile_verification', 'password_reset', 'employer_login', 'contact_login')`,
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
