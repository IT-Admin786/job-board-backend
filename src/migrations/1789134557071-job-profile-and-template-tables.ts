import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobProfileAndTemplateTables1789134557071 implements MigrationInterface {
  name = 'JobProfileAndTemplateTables1789134557071';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "job"."job_profiles" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "job_profile_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(100) NOT NULL, CONSTRAINT "UQ_84408684403414ac453fa63c8ec" UNIQUE ("name"), CONSTRAINT "PK_8f8661f2ed0aa35c36ff670ffff" PRIMARY KEY ("job_profile_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_PROFILES_DELETED_AT" ON "job"."job_profiles" ("deleted_at")`,
    );

    await queryRunner.query(
      `CREATE TYPE "job"."job_profile_templates_type_enum" AS ENUM('description', 'responsibilities', 'requirements', 'preferred_qualifications')`,
    );
    await queryRunner.query(
      `CREATE TABLE "job"."job_profile_templates" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "job_profile_template_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "job_profile_id" uuid NOT NULL, "type" "job"."job_profile_templates_type_enum" NOT NULL, "content" text NOT NULL, "deactivated_at" TIMESTAMP, CONSTRAINT "PK_6a9eb81acbb7b62fcd81e985acc" PRIMARY KEY ("job_profile_template_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_PROFILE_TEMPLATES_DELETED_AT" ON "job"."job_profile_templates" ("deleted_at")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_PROFILE_TEMPLATES_DEACTIVATED_AT" ON "job"."job_profile_templates" ("deactivated_at")`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_profile_templates" ADD CONSTRAINT "FK_8938b47c83e4727d0b641a5bece" FOREIGN KEY ("job_profile_id") REFERENCES "job"."job_profiles"("job_profile_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `CREATE TABLE "job"."job_benefit_templates" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "job_benefit_template_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "content" text NOT NULL, CONSTRAINT "PK_33492b4b221e750a444815d249d" PRIMARY KEY ("job_benefit_template_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_BENEFIT_TEMPLATES_DELETED_AT" ON "job"."job_benefit_templates" ("deleted_at")`,
    );

    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "job_profile_id" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD CONSTRAINT "FK_e0257b5aef4089c4926dcf1a717" FOREIGN KEY ("job_profile_id") REFERENCES "job"."job_profiles"("job_profile_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP CONSTRAINT "FK_e0257b5aef4089c4926dcf1a717"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP COLUMN "job_profile_id"`,
    );

    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_BENEFIT_TEMPLATES_DELETED_AT"`,
    );
    await queryRunner.query(`DROP TABLE "job"."job_benefit_templates"`);

    await queryRunner.query(
      `ALTER TABLE "job"."job_profile_templates" DROP CONSTRAINT "FK_8938b47c83e4727d0b641a5bece"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_PROFILE_TEMPLATES_DEACTIVATED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_PROFILE_TEMPLATES_DELETED_AT"`,
    );
    await queryRunner.query(`DROP TABLE "job"."job_profile_templates"`);
    await queryRunner.query(
      `DROP TYPE "job"."job_profile_templates_type_enum"`,
    );

    await queryRunner.query(`DROP INDEX "job"."IDX_JOB_PROFILES_DELETED_AT"`);
    await queryRunner.query(`DROP TABLE "job"."job_profiles"`);
  }
}
