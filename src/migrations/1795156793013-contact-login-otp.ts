import { MigrationInterface, QueryRunner } from 'typeorm';

export class ContactLoginOtp1795156793013 implements MigrationInterface {
  name = 'ContactLoginOtp1795156793013';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "auth"."verification_tokens_purpose_enum" ADD VALUE 'contact_login'`,
    );
    await queryRunner.query(
      `ALTER TYPE "common"."notifications_type_enum" RENAME TO "notifications_type_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "common"."notifications_type_enum" AS ENUM('job_application_received', 'job_application_confirmation', 'job_application_status_changed', 'contact_email_verification', 'login_otp')`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."notifications" ALTER COLUMN "type" TYPE "common"."notifications_type_enum" USING "type"::"text"::"common"."notifications_type_enum"`,
    );
    await queryRunner.query(`DROP TYPE "common"."notifications_type_enum_old"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "common"."notifications_type_enum_old" AS ENUM('job_application_received', 'job_application_confirmation', 'job_application_status_changed', 'contact_email_verification', 'employer_login_otp')`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."notifications" ALTER COLUMN "type" TYPE "common"."notifications_type_enum_old" USING "type"::"text"::"common"."notifications_type_enum_old"`,
    );
    await queryRunner.query(`DROP TYPE "common"."notifications_type_enum"`);
    await queryRunner.query(
      `ALTER TYPE "common"."notifications_type_enum_old" RENAME TO "notifications_type_enum"`,
    );
    await queryRunner.query(
      `CREATE TYPE "auth"."verification_tokens_purpose_enum_old" AS ENUM('email_verification', 'mobile_verification', 'password_reset', 'employer_login')`,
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
