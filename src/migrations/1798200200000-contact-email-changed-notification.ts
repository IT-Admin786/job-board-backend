import { MigrationInterface, QueryRunner } from 'typeorm';

export class ContactEmailChangedNotification1798200200000 implements MigrationInterface {
  name = 'ContactEmailChangedNotification1798200200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "common"."notifications_type_enum" ADD VALUE 'contact_email_changed'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "common"."notifications_type_enum_old" AS ENUM('job_application_received', 'job_application_confirmation', 'job_application_status_changed', 'contact_email_verification', 'login_otp', 'contact_password_reset', 'contact_info_otp')`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."notifications" ALTER COLUMN "type" TYPE "common"."notifications_type_enum_old" USING "type"::"text"::"common"."notifications_type_enum_old"`,
    );
    await queryRunner.query(`DROP TYPE "common"."notifications_type_enum"`);
    await queryRunner.query(
      `ALTER TYPE "common"."notifications_type_enum_old" RENAME TO "notifications_type_enum"`,
    );
  }
}
