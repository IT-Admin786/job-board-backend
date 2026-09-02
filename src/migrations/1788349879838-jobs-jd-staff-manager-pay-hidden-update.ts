import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobsJdStaffManagerPayHiddenUpdate1788349879838 implements MigrationInterface {
  name = 'JobsJdStaffManagerPayHiddenUpdate1788349879838';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "staff_manager_id" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "responsibilities" text`,
    );
    await queryRunner.query(`ALTER TABLE "job"."jobs" ADD "requirements" text`);
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "preferred_qualifications" text`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "work_schedule" text`,
    );
    await queryRunner.query(`ALTER TABLE "job"."jobs" ADD "benefits" text`);
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "do_not_disclose_pay" boolean`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP CONSTRAINT "FK_0594c12909d7857cbad083854b1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP CONSTRAINT "FK_f89dc71b1e2c865f534050551e8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ALTER COLUMN "manager_id" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ALTER COLUMN "address_id" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ALTER COLUMN "description" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TYPE "job"."jobs_show_pay_by_enum" RENAME TO "jobs_show_pay_by_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "job"."jobs_show_pay_by_enum" AS ENUM('hourly', 'annually')`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ALTER COLUMN "show_pay_by" TYPE "job"."jobs_show_pay_by_enum" USING "show_pay_by"::"text"::"job"."jobs_show_pay_by_enum"`,
    );
    await queryRunner.query(`DROP TYPE "job"."jobs_show_pay_by_enum_old"`);
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD CONSTRAINT "FK_0594c12909d7857cbad083854b1" FOREIGN KEY ("manager_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD CONSTRAINT "FK_f89dc71b1e2c865f534050551e8" FOREIGN KEY ("address_id") REFERENCES "school"."addresses"("address_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP CONSTRAINT "FK_f89dc71b1e2c865f534050551e8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP CONSTRAINT "FK_0594c12909d7857cbad083854b1"`,
    );
    await queryRunner.query(
      `CREATE TYPE "job"."jobs_show_pay_by_enum_old" AS ENUM('hourly', 'daily', 'weekly', 'monthly', 'yearly')`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ALTER COLUMN "show_pay_by" TYPE "job"."jobs_show_pay_by_enum_old" USING "show_pay_by"::"text"::"job"."jobs_show_pay_by_enum_old"`,
    );
    await queryRunner.query(`DROP TYPE "job"."jobs_show_pay_by_enum"`);
    await queryRunner.query(
      `ALTER TYPE "job"."jobs_show_pay_by_enum_old" RENAME TO "jobs_show_pay_by_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ALTER COLUMN "description" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ALTER COLUMN "address_id" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ALTER COLUMN "manager_id" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD CONSTRAINT "FK_f89dc71b1e2c865f534050551e8" FOREIGN KEY ("address_id") REFERENCES "school"."addresses"("address_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD CONSTRAINT "FK_0594c12909d7857cbad083854b1" FOREIGN KEY ("manager_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP COLUMN "do_not_disclose_pay"`,
    );
    await queryRunner.query(`ALTER TABLE "job"."jobs" DROP COLUMN "benefits"`);
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP COLUMN "work_schedule"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP COLUMN "preferred_qualifications"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP COLUMN "requirements"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP COLUMN "responsibilities"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP COLUMN "staff_manager_id"`,
    );
  }
}
