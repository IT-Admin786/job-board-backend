import { MigrationInterface, QueryRunner } from 'typeorm';

export class ContactChanges1790340865652 implements MigrationInterface {
  name = 'ContactChanges1790340865652';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "auth"."UQ_ACTIVE_USER_WORK_MOBILE"`);
    await queryRunner.query(
      `DROP INDEX "auth"."UQ_ACTIVE_USER_ALTERNATE_MOBILE"`,
    );
    await queryRunner.query(`DROP INDEX "auth"."UQ_ACTIVE_USER_MOBILE"`);
    await queryRunner.query(
      `DROP INDEX "auth"."UQ_ACTIVE_USER_ALTERNATE_WORK_EMAIL"`,
    );
    await queryRunner.query(`DROP INDEX "auth"."UQ_ACTIVE_USER_WORK_EMAIL"`);
    await queryRunner.query(
      `DROP INDEX "auth"."UQ_ACTIVE_USER_ALTERNATE_EMAIL"`,
    );
    await queryRunner.query(`DROP INDEX "auth"."UQ_ACTIVE_USER_EMAIL"`);
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP COLUMN "email"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP COLUMN "email_verified_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP COLUMN "alternate_email"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP COLUMN "alternate_email_verified_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP COLUMN "work_email"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP COLUMN "work_email_verified_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP COLUMN "alternate_work_email"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP COLUMN "alternate_work_email_verified_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP COLUMN "mobile"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP COLUMN "mobile_verified_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP COLUMN "alternate_mobile"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP COLUMN "alternate_mobile_verified_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP COLUMN "work_mobile"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP COLUMN "work_mobile_verified_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ALTER COLUMN "lastname" DROP NOT NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_ACTIVE_USER_LINKEDIN_URL" ON "auth"."contacts"  ("linkedin_url") WHERE "deleted_at" IS NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "auth"."UQ_ACTIVE_USER_LINKEDIN_URL"`);
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ALTER COLUMN "lastname" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD "work_mobile_verified_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD "work_mobile" character varying(20)`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD "alternate_mobile_verified_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD "alternate_mobile" character varying(20)`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD "mobile_verified_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD "mobile" character varying(20)`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD "alternate_work_email_verified_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD "alternate_work_email" character varying(255)`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD "work_email_verified_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD "work_email" character varying(255)`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD "alternate_email_verified_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD "alternate_email" character varying(255)`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD "email_verified_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD "email" character varying(255) NOT NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_ACTIVE_USER_EMAIL" ON "auth"."contacts" USING btree ("email") WHERE (deleted_at IS NULL)`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_ACTIVE_USER_ALTERNATE_EMAIL" ON "auth"."contacts" USING btree ("alternate_email") WHERE (deleted_at IS NULL)`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_ACTIVE_USER_WORK_EMAIL" ON "auth"."contacts" USING btree ("work_email") WHERE (deleted_at IS NULL)`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_ACTIVE_USER_ALTERNATE_WORK_EMAIL" ON "auth"."contacts" USING btree ("alternate_work_email") WHERE (deleted_at IS NULL)`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_ACTIVE_USER_MOBILE" ON "auth"."contacts" USING btree ("mobile") WHERE (deleted_at IS NULL)`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_ACTIVE_USER_ALTERNATE_MOBILE" ON "auth"."contacts" USING btree ("alternate_mobile") WHERE (deleted_at IS NULL)`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_ACTIVE_USER_WORK_MOBILE" ON "auth"."contacts" USING btree ("work_mobile") WHERE (deleted_at IS NULL)`,
    );
  }
}
