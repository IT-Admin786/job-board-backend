import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateEmploymentHistoryTableAndUpdateTables1784892313968 implements MigrationInterface {
  name = 'CreateEmploymentHistoryTableAndUpdateTables1784892313968';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "auth"."masters" SET SCHEMA "common"`);
    await queryRunner.query(
      `ALTER TABLE "auth"."role_permissions" DROP CONSTRAINT "FK_e9d4b3d78ded20617706f93a2f8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" DROP CONSTRAINT "FK_159c789ce0a9be494e4ae1ce808"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" DROP CONSTRAINT "FK_5a0cfcffaa1b3d4db0466745e2e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" DROP CONSTRAINT "FK_80c35f168845309d1d1c7c0505e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" DROP CONSTRAINT "FK_cee03a3d5f2a8f1bf9a2399026f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" DROP CONSTRAINT "FK_b4aa1299646e88c67e6f8a05a84"`,
    );
    await queryRunner.query(
      `CREATE TABLE "auth"."contact_employment_histories" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "school_id" uuid, "school_name" character varying(100) NOT NULL, "title" character varying(100) NOT NULL, "employer_address_line_1" character varying, "employer_address_line_2" character varying, "employer_name" character varying(100), "employer_state" character varying, "employer_city" character varying, "employer_zipcode" character varying, "employer_mobile" character varying(20), "employer_email" character varying(255), "supervisor_name" character varying(100), "supervisor_mobile" character varying(20), "supervisor_email" character varying(255), "from_date" date NOT NULL, "to_date" date NOT NULL, "can_contact_employer" boolean NOT NULL DEFAULT true, "reason_for_leaving" text, "description" text, "currently_working" boolean, "contact_employment_history_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "contact_id" uuid NOT NULL, CONSTRAINT "PK_d0478839e844433e658a1fdb0b6" PRIMARY KEY ("contact_employment_history_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_CONTACT_EMPLOYMENT_HISTORIES_DELETED_AT" ON "auth"."contact_employment_histories"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "common"."school_types" ("school_type_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(255) NOT NULL, CONSTRAINT "PK_2fb1c972f24d3c07daad87432fa" PRIMARY KEY ("school_type_id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_educations" DROP COLUMN "type_of_school"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" DROP COLUMN "type_of_school"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_educations" ADD "school_type" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_educations" ADD "school_type_id" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_educations" ADD "school_id" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_languages" ADD "language_id" uuid NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" ADD "school_type" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" ADD "school_type_id" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" ADD "school_id" uuid`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_8782c07a3e1615a81effb499fa" ON "auth"."contact_permissions"  ("contact_id", "master_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_20f8638f7ed8294ef3f1898a28" ON "auth"."contact_languages"  ("contact_id", "language_name") `,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."role_permissions" ADD CONSTRAINT "FK_e9d4b3d78ded20617706f93a2f8" FOREIGN KEY ("master_id") REFERENCES "common"."masters"("master_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_employment_histories" ADD CONSTRAINT "FK_51a3314c8f9132529f42fc96399" FOREIGN KEY ("contact_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_employment_histories" ADD CONSTRAINT "FK_b1b426b747ac0b490f17c80598b" FOREIGN KEY ("school_id") REFERENCES "school"."schools"("school_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" ADD CONSTRAINT "FK_159c789ce0a9be494e4ae1ce808" FOREIGN KEY ("contact_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" ADD CONSTRAINT "FK_cee03a3d5f2a8f1bf9a2399026f" FOREIGN KEY ("country_id") REFERENCES "common"."countries"("country_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" ADD CONSTRAINT "FK_80c35f168845309d1d1c7c0505e" FOREIGN KEY ("state_id") REFERENCES "common"."states"("state_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" ADD CONSTRAINT "FK_5a0cfcffaa1b3d4db0466745e2e" FOREIGN KEY ("city_id") REFERENCES "common"."cities"("city_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_languages" ADD CONSTRAINT "FK_558a750315d51bb18c036f0712f" FOREIGN KEY ("language_id") REFERENCES "common"."languages"("language_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" ADD CONSTRAINT "FK_b4aa1299646e88c67e6f8a05a84" FOREIGN KEY ("contact_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" ADD CONSTRAINT "FK_29fef0d3138a2a7c2b7ae70e8a7" FOREIGN KEY ("school_id") REFERENCES "school"."schools"("school_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" ADD CONSTRAINT "FK_8a181f048dbbaa90e289722cbd8" FOREIGN KEY ("school_type_id") REFERENCES "common"."school_types"("school_type_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" DROP CONSTRAINT "FK_8a181f048dbbaa90e289722cbd8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" DROP CONSTRAINT "FK_29fef0d3138a2a7c2b7ae70e8a7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" DROP CONSTRAINT "FK_b4aa1299646e88c67e6f8a05a84"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_languages" DROP CONSTRAINT "FK_558a750315d51bb18c036f0712f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" DROP CONSTRAINT "FK_5a0cfcffaa1b3d4db0466745e2e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" DROP CONSTRAINT "FK_80c35f168845309d1d1c7c0505e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" DROP CONSTRAINT "FK_cee03a3d5f2a8f1bf9a2399026f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" DROP CONSTRAINT "FK_159c789ce0a9be494e4ae1ce808"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_employment_histories" DROP CONSTRAINT "FK_b1b426b747ac0b490f17c80598b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_employment_histories" DROP CONSTRAINT "FK_51a3314c8f9132529f42fc96399"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."role_permissions" DROP CONSTRAINT "FK_e9d4b3d78ded20617706f93a2f8"`,
    );
    await queryRunner.query(
      `DROP INDEX "auth"."IDX_20f8638f7ed8294ef3f1898a28"`,
    );
    await queryRunner.query(
      `DROP INDEX "auth"."IDX_8782c07a3e1615a81effb499fa"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" DROP COLUMN "school_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" DROP COLUMN "school_type_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" DROP COLUMN "school_type"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_languages" DROP COLUMN "language_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_educations" DROP COLUMN "school_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_educations" DROP COLUMN "school_type_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_educations" DROP COLUMN "school_type"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" ADD "type_of_school" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_educations" ADD "type_of_school" character varying`,
    );
    await queryRunner.query(`DROP TABLE "common"."school_types"`);
    await queryRunner.query(
      `DROP INDEX "auth"."IDX_CONTACT_EMPLOYMENT_HISTORIES_DELETED_AT"`,
    );
    await queryRunner.query(`DROP TABLE "auth"."contact_employment_histories"`);
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" ADD CONSTRAINT "FK_b4aa1299646e88c67e6f8a05a84" FOREIGN KEY ("contact_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" ADD CONSTRAINT "FK_cee03a3d5f2a8f1bf9a2399026f" FOREIGN KEY ("country_id") REFERENCES "common"."countries"("country_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" ADD CONSTRAINT "FK_80c35f168845309d1d1c7c0505e" FOREIGN KEY ("state_id") REFERENCES "common"."states"("state_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" ADD CONSTRAINT "FK_5a0cfcffaa1b3d4db0466745e2e" FOREIGN KEY ("city_id") REFERENCES "common"."cities"("city_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" ADD CONSTRAINT "FK_159c789ce0a9be494e4ae1ce808" FOREIGN KEY ("contact_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."role_permissions" ADD CONSTRAINT "FK_e9d4b3d78ded20617706f93a2f8" FOREIGN KEY ("master_id") REFERENCES "common"."masters"("master_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
