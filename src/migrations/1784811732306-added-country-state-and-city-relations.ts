import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddedCountryStateAndCityRelations1784811732306 implements MigrationInterface {
  name = 'AddedCountryStateAndCityRelations1784811732306';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "job"."job_educations_education_level_enum" AS ENUM('GED', 'Graduate', 'Undergraduate', 'High School')`,
    );
    await queryRunner.query(
      `CREATE TABLE "job"."job_educations" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "education_level" "job"."job_educations_education_level_enum" NOT NULL, "type_of_school" character varying, "name_of_school" character varying NOT NULL, "city" character varying, "state" character varying, "attended_from" date NOT NULL, "attended_to" date, "graduation_date" date, "is_currently_persuing" boolean, "degree" character varying NOT NULL, "major" character varying, "gpa" numeric NOT NULL, "semester_credit_hours_earned" numeric, "job_education_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "job_application_id" uuid NOT NULL, CONSTRAINT "PK_842cf282d477ebcd7aa003a55b8" PRIMARY KEY ("job_education_id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_addresses" ADD CONSTRAINT "FK_737cb7bae26b1dcf385e4260747" FOREIGN KEY ("country_id") REFERENCES "common"."countries"("country_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_addresses" ADD CONSTRAINT "FK_070b8cdc35423eedebae8b10515" FOREIGN KEY ("state_id") REFERENCES "common"."states"("state_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_addresses" ADD CONSTRAINT "FK_b6c51ec57d86b00592a225cb63b" FOREIGN KEY ("city_id") REFERENCES "common"."cities"("city_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."district_addresses" ADD CONSTRAINT "FK_14074182641436c551c10e758b2" FOREIGN KEY ("country_id") REFERENCES "common"."countries"("country_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."district_addresses" ADD CONSTRAINT "FK_f4de02413c24d3e2c206d965942" FOREIGN KEY ("state_id") REFERENCES "common"."states"("state_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."district_addresses" ADD CONSTRAINT "FK_7dc84327c90b17acf31ca0eab52" FOREIGN KEY ("city_id") REFERENCES "common"."cities"("city_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" ADD CONSTRAINT "FK_7e6e26a2975be460965f7af1a3e" FOREIGN KEY ("country_id") REFERENCES "common"."countries"("country_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" ADD CONSTRAINT "FK_508a8c7b4c74aa757de7ec975c2" FOREIGN KEY ("state_id") REFERENCES "common"."states"("state_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" ADD CONSTRAINT "FK_1b504c97c9780d85c9af4bfd376" FOREIGN KEY ("city_id") REFERENCES "common"."cities"("city_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_educations" ADD CONSTRAINT "FK_5538bbe1a9e7b8d58302b246ffe" FOREIGN KEY ("job_application_id") REFERENCES "job"."job_applications"("job_application_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_educations" DROP CONSTRAINT "FK_5538bbe1a9e7b8d58302b246ffe"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" DROP CONSTRAINT "FK_1b504c97c9780d85c9af4bfd376"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" DROP CONSTRAINT "FK_508a8c7b4c74aa757de7ec975c2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" DROP CONSTRAINT "FK_7e6e26a2975be460965f7af1a3e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."district_addresses" DROP CONSTRAINT "FK_7dc84327c90b17acf31ca0eab52"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."district_addresses" DROP CONSTRAINT "FK_f4de02413c24d3e2c206d965942"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."district_addresses" DROP CONSTRAINT "FK_14074182641436c551c10e758b2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_addresses" DROP CONSTRAINT "FK_b6c51ec57d86b00592a225cb63b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_addresses" DROP CONSTRAINT "FK_070b8cdc35423eedebae8b10515"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_addresses" DROP CONSTRAINT "FK_737cb7bae26b1dcf385e4260747"`,
    );
    await queryRunner.query(`DROP TABLE "job"."job_educations"`);
    await queryRunner.query(
      `DROP TYPE "job"."job_educations_education_level_enum"`,
    );
  }
}
