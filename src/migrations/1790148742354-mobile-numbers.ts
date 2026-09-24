import { MigrationInterface, QueryRunner } from 'typeorm';

export class MobileNumbers1790148742354 implements MigrationInterface {
  name = 'MobileNumbers1790148742354';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" DROP CONSTRAINT "FK_job_applications_job_id"`,
    );
    await queryRunner.query(
      `CREATE TYPE "auth"."mobile_numbers_mobile_type_enum" AS ENUM('personal', 'work', 'unknown')`,
    );
    await queryRunner.query(
      `CREATE TABLE "auth"."mobile_numbers" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "mobile_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "contact_id" uuid NOT NULL, "mobile" character varying(20) NOT NULL, "verified_at" TIMESTAMP, "mobile_type" "auth"."mobile_numbers_mobile_type_enum" NOT NULL DEFAULT 'unknown', CONSTRAINT "PK_ef6175b511504f544ef169dae57" PRIMARY KEY ("mobile_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_MOBILE_NUMBERS_DELETED_AT" ON "auth"."mobile_numbers"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_ACTIVE_MOBILE_NUMBERS_MOBILE" ON "auth"."mobile_numbers"  ("mobile") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_ACTIVE_EMAILS_EMAIL" ON "auth"."emails"  ("email") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."mobile_numbers" ADD CONSTRAINT "FK_9c1f4ba80e44da0d4d4538e57ee" FOREIGN KEY ("contact_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."mobile_numbers" DROP CONSTRAINT "FK_9c1f4ba80e44da0d4d4538e57ee"`,
    );
    await queryRunner.query(`DROP INDEX "auth"."UQ_ACTIVE_EMAILS_EMAIL"`);
    await queryRunner.query(
      `DROP INDEX "auth"."UQ_ACTIVE_MOBILE_NUMBERS_MOBILE"`,
    );
    await queryRunner.query(
      `DROP INDEX "auth"."IDX_MOBILE_NUMBERS_DELETED_AT"`,
    );
    await queryRunner.query(`DROP TABLE "auth"."mobile_numbers"`);
    await queryRunner.query(
      `DROP TYPE "auth"."mobile_numbers_mobile_type_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ADD CONSTRAINT "FK_job_applications_job_id" FOREIGN KEY ("job_id") REFERENCES "job"."jobs"("job_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }
}
