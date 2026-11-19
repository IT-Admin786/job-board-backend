import { MigrationInterface, QueryRunner } from 'typeorm';

export class ContactVerificationChanges1795069113027 implements MigrationInterface {
  name = 'ContactVerificationChanges1795069113027';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "common"."notifications_type_enum" ADD VALUE 'contact_email_verification'`,
    );
    await queryRunner.query(
      `ALTER TYPE "common"."notifications_type_enum" ADD VALUE 'employer_login_otp'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "common"."notifications_type_enum_old" AS ENUM('job_application_received', 'job_application_confirmation', 'job_application_status_changed')`,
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
