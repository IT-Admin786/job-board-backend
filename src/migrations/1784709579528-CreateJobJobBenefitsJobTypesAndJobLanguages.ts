import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateJobJobBenefitsJobTypesAndJobLanguages1784709579528 implements MigrationInterface {
  name = 'CreateJobJobBenefitsJobTypesAndJobLanguages1784709579528';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "common"."languages" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "language_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(100) NOT NULL, CONSTRAINT "UQ_9c0e155475f0aa782e4a6178969" UNIQUE ("name"), CONSTRAINT "PK_108420613c85f301619cf49234d" PRIMARY KEY ("language_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_COMMON_LANGUAGES_DELETED_AT" ON "common"."languages"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "job"."job_benefits" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "job_benefit_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "job_id" uuid NOT NULL, "name" character varying(255) NOT NULL, CONSTRAINT "UQ_886027ba62e6f508540558daa7c" UNIQUE ("name"), CONSTRAINT "PK_ea3e9fb8278d997b6f244aadb7c" PRIMARY KEY ("job_benefit_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_JOB_BENEFITS_DELETED_AT" ON "job"."job_benefits"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "job"."benefits" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "benefit_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(255) NOT NULL, CONSTRAINT "UQ_b7a5a82be529f27947ab8a4094d" UNIQUE ("name"), CONSTRAINT "PK_a61b247334589ba97308a64a734" PRIMARY KEY ("benefit_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_BENEFITS_DELETED_AT" ON "job"."benefits"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "job"."job_languages" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "job_language_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "job_id" uuid NOT NULL, "name" character varying(255) NOT NULL, CONSTRAINT "PK_a9706a3f5784fd2691f3acc1242" PRIMARY KEY ("job_language_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_LANGUAGES_DELETED_AT" ON "job"."job_languages"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "job"."job_types" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "job_type_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "job_id" uuid NOT NULL, "name" character varying(255) NOT NULL, CONSTRAINT "UQ_e7b3320f76c8a9f4e73dbb191d7" UNIQUE ("name"), CONSTRAINT "PK_83bd24ce8e44970bad70a330e8b" PRIMARY KEY ("job_type_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_JOB_TYPES_DELETED_AT" ON "job"."job_types"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE TYPE "job"."jobs_status_enum" AS ENUM('pending', 'open', 'closed', 'paused')`,
    );
    await queryRunner.query(
      `CREATE TYPE "job"."jobs_contract_duration_unit_enum" AS ENUM('days', 'weeks', 'months', 'years')`,
    );
    await queryRunner.query(
      `CREATE TABLE "job"."jobs" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "job_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "school_id" uuid NOT NULL, "title" character varying(255) NOT NULL, "description" text NOT NULL, "recruitment_timeline" character varying(255), "no_of_positions" integer, "apply_from_url" text, "location_type" character varying(255), "min_pay" integer, "max_pay" integer, "show_pay_by" integer, "urgently_needed" boolean, "status" "job"."jobs_status_enum" NOT NULL DEFAULT 'pending', "contract_duration" integer, "contract_duration_unit" "job"."jobs_contract_duration_unit_enum", "expected_hours" integer, "posted_on" TIMESTAMP, "expires_at" TIMESTAMP, CONSTRAINT "PK_75f2e130e4b1372fea0b6248a17" PRIMARY KEY ("job_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "job"."types" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "type_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(255) NOT NULL, CONSTRAINT "UQ_fa170fda66d232af69b7f880c9e" UNIQUE ("name"), CONSTRAINT "PK_053ac02f922b9299f0bf2c67c1f" PRIMARY KEY ("type_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_TYPES_DELETED_AT" ON "job"."types"  ("deleted_at") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "job"."IDX_JOB_TYPES_DELETED_AT"`);
    await queryRunner.query(`DROP TABLE "job"."types"`);
    await queryRunner.query(`DROP TABLE "job"."jobs"`);
    await queryRunner.query(
      `DROP TYPE "job"."jobs_contract_duration_unit_enum"`,
    );
    await queryRunner.query(`DROP TYPE "job"."jobs_status_enum"`);
    await queryRunner.query(`DROP INDEX "job"."IDX_JOB_JOB_TYPES_DELETED_AT"`);
    await queryRunner.query(`DROP TABLE "job"."job_types"`);
    await queryRunner.query(`DROP INDEX "job"."IDX_JOB_LANGUAGES_DELETED_AT"`);
    await queryRunner.query(`DROP TABLE "job"."job_languages"`);
    await queryRunner.query(`DROP INDEX "job"."IDX_JOB_BENEFITS_DELETED_AT"`);
    await queryRunner.query(`DROP TABLE "job"."benefits"`);
    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_JOB_BENEFITS_DELETED_AT"`,
    );
    await queryRunner.query(`DROP TABLE "job"."job_benefits"`);
    await queryRunner.query(
      `DROP INDEX "common"."IDX_COMMON_LANGUAGES_DELETED_AT"`,
    );
    await queryRunner.query(`DROP TABLE "common"."languages"`);
  }
}
