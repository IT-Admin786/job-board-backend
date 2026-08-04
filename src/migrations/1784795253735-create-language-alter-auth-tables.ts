import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateLanguageAlterAuthTables1784795253735 implements MigrationInterface {
  name = 'CreateLanguageAlterAuthTables1784795253735';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_permissions" DROP CONSTRAINT "FK_9deb8744f559c0c3da818cd31bb"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_permissions" DROP CONSTRAINT "FK_22d88c08c91f344072a16dde6a0"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."role_permissions" DROP CONSTRAINT "FK_399ef1c33bd9e8208fd79780344"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."role_permissions" DROP CONSTRAINT "FK_1bbdad64617327b23ba035ff372"`,
    );
    await queryRunner.query(
      `CREATE TYPE "auth"."contact_languages_speaking_ability_enum" AS ENUM('None', 'Basic', 'Moderate', 'Fluent')`,
    );
    await queryRunner.query(
      `CREATE TYPE "auth"."contact_languages_reading_ability_enum" AS ENUM('None', 'Basic', 'Moderate', 'Fluent')`,
    );
    await queryRunner.query(
      `CREATE TYPE "auth"."contact_languages_writing_ability_enum" AS ENUM('None', 'Basic', 'Moderate', 'Fluent')`,
    );
    await queryRunner.query(
      `CREATE TABLE "auth"."contact_languages" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "contact_language_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "language_name" character varying(255) NOT NULL, "contact_id" uuid NOT NULL, "speaking_ability" "auth"."contact_languages_speaking_ability_enum" NOT NULL DEFAULT 'None', "reading_ability" "auth"."contact_languages_reading_ability_enum" NOT NULL DEFAULT 'None', "writing_ability" "auth"."contact_languages_writing_ability_enum" NOT NULL DEFAULT 'None', CONSTRAINT "PK_05adbe67873812c1ed81f0e99f0" PRIMARY KEY ("contact_language_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_CONTACT_LANGUAGES_DELETED_AT" ON "auth"."contact_languages"  ("deleted_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_permissions" DROP COLUMN "contactContactId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_permissions" DROP COLUMN "masterMasterId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."role_permissions" DROP COLUMN "roleRoleId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."role_permissions" DROP COLUMN "masterMasterId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_permissions" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_permissions" ADD "updated_at" TIMESTAMP DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_permissions" ADD "deleted_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_CONTACT_CONTACT_PERMISSION_DELETED_AT" ON "auth"."contact_permissions"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_MASTERS_DELETED_AT" ON "auth"."masters"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ROLE_PERMISSION_DELETED_AT" ON "auth"."role_permissions"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ROLES_DELETED_AT" ON "auth"."roles"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_CONTACT_DELETED_AT" ON "auth"."contacts"  ("deleted_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_permissions" ADD CONSTRAINT "FK_c753e8930f86d703135c899975a" FOREIGN KEY ("contact_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_permissions" ADD CONSTRAINT "FK_c10002f918564ab91e03cbbf0c7" FOREIGN KEY ("master_id") REFERENCES "auth"."masters"("master_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."role_permissions" ADD CONSTRAINT "FK_178199805b901ccd220ab7740ec" FOREIGN KEY ("role_id") REFERENCES "auth"."roles"("role_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."role_permissions" ADD CONSTRAINT "FK_e9d4b3d78ded20617706f93a2f8" FOREIGN KEY ("master_id") REFERENCES "auth"."masters"("master_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_languages" ADD CONSTRAINT "FK_d05be624fd2c12af49db8e2a979" FOREIGN KEY ("contact_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_languages" DROP CONSTRAINT "FK_d05be624fd2c12af49db8e2a979"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."role_permissions" DROP CONSTRAINT "FK_e9d4b3d78ded20617706f93a2f8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."role_permissions" DROP CONSTRAINT "FK_178199805b901ccd220ab7740ec"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_permissions" DROP CONSTRAINT "FK_c10002f918564ab91e03cbbf0c7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_permissions" DROP CONSTRAINT "FK_c753e8930f86d703135c899975a"`,
    );
    await queryRunner.query(`DROP INDEX "auth"."IDX_CONTACT_DELETED_AT"`);
    await queryRunner.query(`DROP INDEX "auth"."IDX_ROLES_DELETED_AT"`);
    await queryRunner.query(
      `DROP INDEX "auth"."IDX_ROLE_PERMISSION_DELETED_AT"`,
    );
    await queryRunner.query(`DROP INDEX "auth"."IDX_MASTERS_DELETED_AT"`);
    await queryRunner.query(
      `DROP INDEX "auth"."IDX_CONTACT_CONTACT_PERMISSION_DELETED_AT"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_permissions" DROP COLUMN "deleted_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_permissions" DROP COLUMN "updated_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_permissions" DROP COLUMN "created_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."role_permissions" ADD "masterMasterId" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."role_permissions" ADD "roleRoleId" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_permissions" ADD "masterMasterId" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_permissions" ADD "contactContactId" uuid`,
    );
    await queryRunner.query(
      `DROP INDEX "auth"."IDX_CONTACT_LANGUAGES_DELETED_AT"`,
    );
    await queryRunner.query(`DROP TABLE "auth"."contact_languages"`);
    await queryRunner.query(
      `DROP TYPE "auth"."contact_languages_writing_ability_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE "auth"."contact_languages_reading_ability_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE "auth"."contact_languages_speaking_ability_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."role_permissions" ADD CONSTRAINT "FK_1bbdad64617327b23ba035ff372" FOREIGN KEY ("masterMasterId") REFERENCES "auth"."masters"("master_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."role_permissions" ADD CONSTRAINT "FK_399ef1c33bd9e8208fd79780344" FOREIGN KEY ("roleRoleId") REFERENCES "auth"."roles"("role_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_permissions" ADD CONSTRAINT "FK_22d88c08c91f344072a16dde6a0" FOREIGN KEY ("masterMasterId") REFERENCES "auth"."masters"("master_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_permissions" ADD CONSTRAINT "FK_9deb8744f559c0c3da818cd31bb" FOREIGN KEY ("contactContactId") REFERENCES "auth"."contacts"("contact_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
