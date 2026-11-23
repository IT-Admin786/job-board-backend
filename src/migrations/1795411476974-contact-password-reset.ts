import { MigrationInterface, QueryRunner } from 'typeorm';

export class ContactPasswordReset1795411476974 implements MigrationInterface {
  name = 'ContactPasswordReset1795411476974';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "common"."notifications_type_enum" RENAME TO "notifications_type_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "common"."notifications_type_enum" AS ENUM('job_application_received', 'job_application_confirmation', 'job_application_status_changed', 'contact_email_verification', 'login_otp', 'contact_password_reset')`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."notifications" ALTER COLUMN "type" TYPE "common"."notifications_type_enum" USING "type"::"text"::"common"."notifications_type_enum"`,
    );
    await queryRunner.query(`DROP TYPE "common"."notifications_type_enum_old"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "common"."notifications_type_enum_old" AS ENUM('job_application_received', 'job_application_confirmation', 'job_application_status_changed', 'contact_email_verification', 'login_otp')`,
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
