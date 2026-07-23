import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateContactEducationTable1784804660151 implements MigrationInterface {
  name = 'CreateContactEducationTable1784804660151';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "auth"."contact_education_education_level_enum" AS ENUM('GED', 'Graduate', 'Undergraduate', 'High School')`,
    );
    await queryRunner.query(
      `CREATE TABLE "auth"."contact_education" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "education_level" "auth"."contact_education_education_level_enum" NOT NULL, "type_of_school" character varying, "name_of_school" character varying NOT NULL, "city" character varying, "state" character varying, "attended_from" date NOT NULL, "attended_to" date, "graduation_date" date, "is_currently_persuing" boolean, "degree" character varying, "major" character varying, "gpa" character varying, "semester_credit_hours_earned" character varying, "contact_education_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "contact_id" uuid NOT NULL, CONSTRAINT "PK_1627e93d167ddc3897f04dcf83e" PRIMARY KEY ("contact_education_id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_CONTACT_CURRENTLY_WORKING" ON "auth"."contact_education"  ("contact_id") WHERE is_currently_persuing = true`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_CONTACT_EDUCATION_DELETED_AT" ON "auth"."contact_education"  ("deleted_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_education" ADD CONSTRAINT "FK_c5a7e307e1ec5be9c85585cf604" FOREIGN KEY ("contact_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_education" DROP CONSTRAINT "FK_c5a7e307e1ec5be9c85585cf604"`,
    );
    await queryRunner.query(
      `DROP INDEX "auth"."IDX_CONTACT_EDUCATION_DELETED_AT"`,
    );
    await queryRunner.query(`DROP INDEX "auth"."UQ_CONTACT_CURRENTLY_WORKING"`);
    await queryRunner.query(`DROP TABLE "auth"."contact_education"`);
    await queryRunner.query(
      `DROP TYPE "auth"."contact_education_education_level_enum"`,
    );
  }
}
