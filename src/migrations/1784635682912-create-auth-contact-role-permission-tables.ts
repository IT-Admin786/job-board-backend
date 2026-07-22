import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAuthContactRolePermissionTables1784635682912 implements MigrationInterface {
  name = 'CreateAuthContactRolePermissionTables1784635682912';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "auth"."contacts_gender_enum" AS ENUM('MALE', 'FEMALE', 'PERFER_NOT_TO_SAY')`,
    );
    await queryRunner.query(
      `CREATE TABLE "auth"."contacts" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "contact_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "firstname" character varying(100) NOT NULL, "lastname" character varying(100) NOT NULL, "bio" text, "website_url" text, "profile_url" text, "email" character varying(255) NOT NULL, "email_verified_at" TIMESTAMP, "alternate_email" character varying(255), "alternate_email_verified_at" TIMESTAMP, "work_email" character varying(255), "work_email_verified_at" TIMESTAMP, "alternate_work_email" character varying(255), "alternate_work_email_verified_at" TIMESTAMP, "mobile_country_code" character varying(10) NOT NULL, "mobile" character varying(20) NOT NULL, "mobile_verified_at" TIMESTAMP, "alternate_mobile_country_code" character varying(10), "alternate_mobile" character varying(20), "alternate_mobile_verified_at" TIMESTAMP, "work_mobile_country_code" character varying(10), "work_mobile" character varying(20), "work_mobile_verified_at" TIMESTAMP, "password_hash" character varying(255) NOT NULL, "gender" "auth"."contacts_gender_enum", "dob" date, "credits_beyond_degree" integer, "failed_login_attempts" integer, "registered_at" TIMESTAMP, "last_logged_at" TIMESTAMP NOT NULL, "role_id" uuid NOT NULL, "roleRoleId" uuid, CONSTRAINT "PK_b85c417d6af2e06ff6ba8c8234d" PRIMARY KEY ("contact_id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_ACTIVE_USER_WORK_MOBILE" ON "auth"."contacts"  ("work_mobile") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_ACTIVE_USER_ALTERNATE_MOBILE" ON "auth"."contacts"  ("alternate_mobile") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_ACTIVE_USER_MOBILE" ON "auth"."contacts"  ("mobile") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_ACTIVE_USER_ALTERNATE_WORK_EMAIL" ON "auth"."contacts"  ("alternate_work_email") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_ACTIVE_USER_WORK_EMAIL" ON "auth"."contacts"  ("work_email") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_ACTIVE_USER_ALTERNATE_EMAIL" ON "auth"."contacts"  ("alternate_email") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_ACTIVE_USER_EMAIL" ON "auth"."contacts"  ("email") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE TABLE "auth"."roles" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "role_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(100) NOT NULL, "description" text, "priority" integer NOT NULL DEFAULT '0', "is_system_defined" boolean NOT NULL, "deactivated_at" TIMESTAMP, CONSTRAINT "PK_09f4c8130b54f35925588a37b6a" PRIMARY KEY ("role_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "auth"."role_permissions" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "role_permission_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "role_id" uuid NOT NULL, "master_id" uuid NOT NULL, "can_view" boolean NOT NULL, "can_add" boolean NOT NULL, "can_edit" boolean NOT NULL, "can_delete" boolean NOT NULL, "roleRoleId" uuid, "masterMasterId" uuid, CONSTRAINT "PK_a10e0ecd5c78ec07e3a3ad46b6a" PRIMARY KEY ("role_permission_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "auth"."masters" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "master_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(100) NOT NULL, "description" text, "deactivated_at" TIMESTAMP, CONSTRAINT "PK_8fcc03f26d227d6372600408ce7" PRIMARY KEY ("master_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "auth"."contact_permissions" ("contact_permission_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "contact_id" uuid NOT NULL, "master_id" uuid NOT NULL, "can_view" boolean NOT NULL, "can_add" boolean NOT NULL, "can_edit" boolean NOT NULL, "can_delete" boolean NOT NULL, "contactContactId" uuid, "masterMasterId" uuid, CONSTRAINT "PK_b88e5759cfa5b822461b7da4892" PRIMARY KEY ("contact_permission_id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."countries" ADD "deleted_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."states" ADD "deleted_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."cities" ADD "deleted_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" ADD "updated_at" TIMESTAMP DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" ADD "deleted_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."districts" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."districts" ADD "updated_at" TIMESTAMP DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."districts" ADD "deleted_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD CONSTRAINT "FK_fc23dd846245e7980616823fd3f" FOREIGN KEY ("roleRoleId") REFERENCES "auth"."roles"("role_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."role_permissions" ADD CONSTRAINT "FK_399ef1c33bd9e8208fd79780344" FOREIGN KEY ("roleRoleId") REFERENCES "auth"."roles"("role_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."role_permissions" ADD CONSTRAINT "FK_1bbdad64617327b23ba035ff372" FOREIGN KEY ("masterMasterId") REFERENCES "auth"."masters"("master_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_permissions" ADD CONSTRAINT "FK_9deb8744f559c0c3da818cd31bb" FOREIGN KEY ("contactContactId") REFERENCES "auth"."contacts"("contact_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_permissions" ADD CONSTRAINT "FK_22d88c08c91f344072a16dde6a0" FOREIGN KEY ("masterMasterId") REFERENCES "auth"."masters"("master_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_permissions" DROP CONSTRAINT "FK_22d88c08c91f344072a16dde6a0"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_permissions" DROP CONSTRAINT "FK_9deb8744f559c0c3da818cd31bb"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."role_permissions" DROP CONSTRAINT "FK_1bbdad64617327b23ba035ff372"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."role_permissions" DROP CONSTRAINT "FK_399ef1c33bd9e8208fd79780344"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP CONSTRAINT "FK_fc23dd846245e7980616823fd3f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."districts" DROP COLUMN "deleted_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."districts" DROP COLUMN "updated_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."districts" DROP COLUMN "created_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" DROP COLUMN "deleted_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" DROP COLUMN "updated_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" DROP COLUMN "created_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."cities" DROP COLUMN "deleted_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."states" DROP COLUMN "deleted_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."countries" DROP COLUMN "deleted_at"`,
    );
    await queryRunner.query(`DROP TABLE "auth"."contact_permissions"`);
    await queryRunner.query(`DROP TABLE "auth"."masters"`);
    await queryRunner.query(`DROP TABLE "auth"."role_permissions"`);
    await queryRunner.query(`DROP TABLE "auth"."roles"`);
    await queryRunner.query(`DROP INDEX "auth"."UQ_ACTIVE_USER_EMAIL"`);
    await queryRunner.query(
      `DROP INDEX "auth"."UQ_ACTIVE_USER_ALTERNATE_EMAIL"`,
    );
    await queryRunner.query(`DROP INDEX "auth"."UQ_ACTIVE_USER_WORK_EMAIL"`);
    await queryRunner.query(
      `DROP INDEX "auth"."UQ_ACTIVE_USER_ALTERNATE_WORK_EMAIL"`,
    );
    await queryRunner.query(`DROP INDEX "auth"."UQ_ACTIVE_USER_MOBILE"`);
    await queryRunner.query(
      `DROP INDEX "auth"."UQ_ACTIVE_USER_ALTERNATE_MOBILE"`,
    );
    await queryRunner.query(`DROP INDEX "auth"."UQ_ACTIVE_USER_WORK_MOBILE"`);
    await queryRunner.query(`DROP TABLE "auth"."contacts"`);
    await queryRunner.query(`DROP TYPE "auth"."contacts_gender_enum"`);
  }
}
