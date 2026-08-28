import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateJobTable1787814766108 implements MigrationInterface {
  name = 'UpdateJobTable1787814766108';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_addresses" DROP CONSTRAINT "FK_a087d81ebf8002c99f755a10dd4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP CONSTRAINT "FK_8f9769aed12ab3b3c530b14c5ca"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_addresses" DROP COLUMN "job_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP COLUMN "recruitment_timeline"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP COLUMN "contract_duration"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP COLUMN "contract_duration_unit"`,
    );
    await queryRunner.query(
      `DROP TYPE "job"."jobs_contract_duration_unit_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP COLUMN "recruitment_timeline_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "manager_id" uuid NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "address_id" uuid NOT NULL`,
    );
    await queryRunner.query(
      `CREATE TYPE "job"."jobs_contract_type_enum" AS ENUM('full_time', 'part_time', 'contract', 'temporary', 'internship')`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "contract_type" "job"."jobs_contract_type_enum"`,
    );
    await queryRunner.query(
      `CREATE TYPE "job"."jobs_payment_cycle_enum" AS ENUM('hourly', 'daily', 'weekly', 'monthly', 'yearly')`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "payment_cycle" "job"."jobs_payment_cycle_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP COLUMN "apply_from_url"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "apply_from_url" character varying(255)`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP COLUMN "location_type"`,
    );
    await queryRunner.query(
      `CREATE TYPE "job"."jobs_location_type_enum" AS ENUM('remote', 'on_site', 'hybrid')`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "location_type" "job"."jobs_location_type_enum"`,
    );
    await queryRunner.query(`ALTER TABLE "job"."jobs" DROP COLUMN "min_pay"`);
    await queryRunner.query(`ALTER TABLE "job"."jobs" ADD "min_pay" bigint`);
    await queryRunner.query(`ALTER TABLE "job"."jobs" DROP COLUMN "max_pay"`);
    await queryRunner.query(`ALTER TABLE "job"."jobs" ADD "max_pay" bigint`);
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP COLUMN "show_pay_by"`,
    );
    await queryRunner.query(
      `CREATE TYPE "job"."jobs_show_pay_by_enum" AS ENUM('hourly', 'daily', 'weekly', 'monthly', 'yearly')`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "show_pay_by" "job"."jobs_show_pay_by_enum"`,
    );
    await queryRunner.query(`ALTER TABLE "job"."jobs" DROP COLUMN "posted_on"`);
    await queryRunner.query(`ALTER TABLE "job"."jobs" ADD "posted_on" date`);
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP COLUMN "expires_at"`,
    );
    await queryRunner.query(`ALTER TABLE "job"."jobs" ADD "expires_at" date`);
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD CONSTRAINT "FK_0594c12909d7857cbad083854b1" FOREIGN KEY ("manager_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD CONSTRAINT "FK_f89dc71b1e2c865f534050551e8" FOREIGN KEY ("address_id") REFERENCES "job"."job_addresses"("job_address_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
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
      `ALTER TABLE "job"."jobs" DROP COLUMN "expires_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "expires_at" TIMESTAMP`,
    );
    await queryRunner.query(`ALTER TABLE "job"."jobs" DROP COLUMN "posted_on"`);
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "posted_on" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP COLUMN "show_pay_by"`,
    );
    await queryRunner.query(`DROP TYPE "job"."jobs_show_pay_by_enum"`);
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "show_pay_by" integer`,
    );
    await queryRunner.query(`ALTER TABLE "job"."jobs" DROP COLUMN "max_pay"`);
    await queryRunner.query(`ALTER TABLE "job"."jobs" ADD "max_pay" integer`);
    await queryRunner.query(`ALTER TABLE "job"."jobs" DROP COLUMN "min_pay"`);
    await queryRunner.query(`ALTER TABLE "job"."jobs" ADD "min_pay" integer`);
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP COLUMN "location_type"`,
    );
    await queryRunner.query(`DROP TYPE "job"."jobs_location_type_enum"`);
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "location_type" character varying(255)`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP COLUMN "apply_from_url"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "apply_from_url" text`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP COLUMN "payment_cycle"`,
    );
    await queryRunner.query(`DROP TYPE "job"."jobs_payment_cycle_enum"`);
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP COLUMN "contract_type"`,
    );
    await queryRunner.query(`DROP TYPE "job"."jobs_contract_type_enum"`);
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP COLUMN "address_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP COLUMN "manager_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "recruitment_timeline_id" uuid NOT NULL`,
    );
    await queryRunner.query(
      `CREATE TYPE "job"."jobs_contract_duration_unit_enum" AS ENUM('days', 'weeks', 'months', 'years')`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "contract_duration_unit" "job"."jobs_contract_duration_unit_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "contract_duration" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "recruitment_timeline" character varying(255)`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_addresses" ADD "job_id" uuid NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD CONSTRAINT "FK_8f9769aed12ab3b3c530b14c5ca" FOREIGN KEY ("recruitment_timeline_id") REFERENCES "job"."job_recruitment_timelines"("job_recruitment_timeline_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_addresses" ADD CONSTRAINT "FK_a087d81ebf8002c99f755a10dd4" FOREIGN KEY ("job_id") REFERENCES "job"."jobs"("job_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }
}
