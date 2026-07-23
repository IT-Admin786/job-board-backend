import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateContactEducationsTable1784806969921 implements MigrationInterface {
  name = 'CreateContactEducationsTable1784806969921';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "auth"."contact_educations_education_level_enum" AS ENUM('GED', 'Graduate', 'Undergraduate', 'High School')`,
    );
    await queryRunner.query(
      `CREATE TABLE "auth"."contact_educations" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "education_level" "auth"."contact_educations_education_level_enum" NOT NULL, "type_of_school" character varying, "name_of_school" character varying NOT NULL, "city" character varying, "state" character varying, "attended_from" date NOT NULL, "attended_to" date, "graduation_date" date, "is_currently_persuing" boolean, "degree" character varying NOT NULL, "major" character varying, "gpa" numeric NOT NULL, "semester_credit_hours_earned" numeric, "contact_education_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "contact_id" uuid NOT NULL, CONSTRAINT "PK_94831fa8b0fd1f01d91a8a6bbf5" PRIMARY KEY ("contact_education_id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_CONTACT_CURRENTLY_WORKING" ON "auth"."contact_educations"  ("contact_id") WHERE is_currently_persuing = true`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_CONTACT_EDUCATION_DELETED_AT" ON "auth"."contact_educations"  ("deleted_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" ADD CONSTRAINT "FK_b4aa1299646e88c67e6f8a05a84" FOREIGN KEY ("contact_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" DROP CONSTRAINT "FK_b4aa1299646e88c67e6f8a05a84"`,
    );
    await queryRunner.query(
      `DROP INDEX "auth"."IDX_CONTACT_EDUCATION_DELETED_AT"`,
    );
    await queryRunner.query(`DROP INDEX "auth"."UQ_CONTACT_CURRENTLY_WORKING"`);
    await queryRunner.query(`DROP TABLE "auth"."contact_educations"`);
    await queryRunner.query(
      `DROP TYPE "auth"."contact_educations_education_level_enum"`,
    );
  }
}
