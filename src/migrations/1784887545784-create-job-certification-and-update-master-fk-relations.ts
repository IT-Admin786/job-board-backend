import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateJobCertificationAndUpdateMasterFkRelations1784887545784 implements MigrationInterface {
  name = 'CreateJobCertificationAndUpdateMasterFkRelations1784887545784';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "job"."job_references" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "label" character varying(255) NOT NULL, "address_line_1" text NOT NULL, "address_line_2" text, "country_id" integer NOT NULL, "state_id" integer NOT NULL, "city_id" integer NOT NULL, "zip_code" character varying(10) NOT NULL, "location" geography(Point,4326), "firstname" character varying(100) NOT NULL, "lastname" character varying(100) NOT NULL, "title" character varying(100) NOT NULL, "relationship" character varying(255) NOT NULL, "email" character varying(255) NOT NULL, "mobile" character varying(20) NOT NULL, "from_date" date NOT NULL, "to_date" date NOT NULL, "reference_letter" character varying, "job_reference_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "job_application_id" uuid NOT NULL, CONSTRAINT "PK_ebe16b14ff1858af62c7de7d0df" PRIMARY KEY ("job_reference_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "common"."certification_areas" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "certification_area_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(255) NOT NULL, CONSTRAINT "PK_f133d7c5f24a2f9631ae8c8764b" PRIMARY KEY ("certification_area_id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "job"."job_certifications_certification_state_enum" AS ENUM('pursuing', 'completed')`,
    );
    await queryRunner.query(
      `CREATE TABLE "job"."job_certifications" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "certification_area" character varying(255) NOT NULL, "certification_area_id" uuid NOT NULL, "certification_area_type" character varying(255) NOT NULL, "certification_area_type_id" uuid NOT NULL, "grade_level" character varying(255) NOT NULL, "expiration_date" date NOT NULL, "certification_state" "job"."job_certifications_certification_state_enum" NOT NULL DEFAULT 'completed', "job_certification_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "job_application_id" uuid NOT NULL, CONSTRAINT "PK_fcd3325baab14a0689521b689b0" PRIMARY KEY ("job_certification_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "common"."certification_area_types" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "certification_area_type_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(255) NOT NULL, CONSTRAINT "PK_7273e049a7c0b3c8c8915b285e9" PRIMARY KEY ("certification_area_type_id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_benefits" ADD "benefit_id" uuid NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_types" ADD "type_id" uuid NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_languages" ADD "language_id" uuid NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "recruitment_timeline_id" uuid NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_benefits" ADD CONSTRAINT "FK_fca8e61e5f019b4b0d1c829f512" FOREIGN KEY ("benefit_id") REFERENCES "job"."benefits"("benefit_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_types" ADD CONSTRAINT "FK_dfaeda15a8dd2df86b8de4e9adb" FOREIGN KEY ("type_id") REFERENCES "job"."types"("type_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_languages" ADD CONSTRAINT "FK_cd9bfa71564f7bbd6ec4f912e13" FOREIGN KEY ("language_id") REFERENCES "common"."languages"("language_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD CONSTRAINT "FK_8f9769aed12ab3b3c530b14c5ca" FOREIGN KEY ("recruitment_timeline_id") REFERENCES "job"."job_recruitment_timelines"("job_recruitment_timeline_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_references" ADD CONSTRAINT "FK_0ab35bb18538ae8b3531219ade6" FOREIGN KEY ("job_application_id") REFERENCES "job"."job_applications"("job_application_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" ADD CONSTRAINT "FK_e09e254c1a3c8018345ed7a53ef" FOREIGN KEY ("certification_area_id") REFERENCES "common"."certification_areas"("certification_area_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" ADD CONSTRAINT "FK_44ce15834cce71bc4a50deb07e1" FOREIGN KEY ("certification_area_type_id") REFERENCES "common"."certification_area_types"("certification_area_type_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" DROP CONSTRAINT "FK_44ce15834cce71bc4a50deb07e1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" DROP CONSTRAINT "FK_e09e254c1a3c8018345ed7a53ef"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_references" DROP CONSTRAINT "FK_0ab35bb18538ae8b3531219ade6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP CONSTRAINT "FK_8f9769aed12ab3b3c530b14c5ca"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_languages" DROP CONSTRAINT "FK_cd9bfa71564f7bbd6ec4f912e13"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_types" DROP CONSTRAINT "FK_dfaeda15a8dd2df86b8de4e9adb"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_benefits" DROP CONSTRAINT "FK_fca8e61e5f019b4b0d1c829f512"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP COLUMN "recruitment_timeline_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_languages" DROP COLUMN "language_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_types" DROP COLUMN "type_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_benefits" DROP COLUMN "benefit_id"`,
    );
    await queryRunner.query(`DROP TABLE "common"."certification_area_types"`);
    await queryRunner.query(`DROP TABLE "job"."job_certifications"`);
    await queryRunner.query(
      `DROP TYPE "job"."job_certifications_certification_state_enum"`,
    );
    await queryRunner.query(`DROP TABLE "common"."certification_areas"`);
    await queryRunner.query(`DROP TABLE "job"."job_references"`);
  }
}
