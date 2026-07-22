import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateJobAddressesJobRecruitmentAndSomeJobRelations1784722111456 implements MigrationInterface {
  name = 'CreateJobAddressesJobRecruitmentAndSomeJobRelations1784722111456';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "job"."job_addresses" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "job_address_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "job_id" uuid NOT NULL, "label" character varying(255) NOT NULL, "address_line_1" text NOT NULL, "address_line_2" text, "country_id" integer NOT NULL, "state_id" integer NOT NULL, "city_id" integer NOT NULL, "zip_code" character varying(10) NOT NULL, "location" geography(Point,4326), CONSTRAINT "PK_b290d59b9238ce5d6ed90048997" PRIMARY KEY ("job_address_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_ADDRESSES_DELETED_AT" ON "job"."job_addresses"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "job"."job_recruitment_timelines" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "job_recruitment_timeline_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(255) NOT NULL, CONSTRAINT "PK_7352040cca2a4b66ff4ca801757" PRIMARY KEY ("job_recruitment_timeline_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_RECRUITMENT_TIMELINES_DELETED_AT" ON "job"."job_recruitment_timelines"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOBS_DELETED_AT" ON "job"."jobs"  ("deleted_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_benefits" ADD CONSTRAINT "FK_3dff34bbd5ed87f7ca1097b2ae4" FOREIGN KEY ("job_id") REFERENCES "job"."jobs"("job_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_types" ADD CONSTRAINT "FK_b0a69bab5ab0954c3535dc76e67" FOREIGN KEY ("job_id") REFERENCES "job"."jobs"("job_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_languages" ADD CONSTRAINT "FK_1cc003992e702024c50e5385fa1" FOREIGN KEY ("job_id") REFERENCES "job"."jobs"("job_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_addresses" ADD CONSTRAINT "FK_a087d81ebf8002c99f755a10dd4" FOREIGN KEY ("job_id") REFERENCES "job"."jobs"("job_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_addresses" DROP CONSTRAINT "FK_a087d81ebf8002c99f755a10dd4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_languages" DROP CONSTRAINT "FK_1cc003992e702024c50e5385fa1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_types" DROP CONSTRAINT "FK_b0a69bab5ab0954c3535dc76e67"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_benefits" DROP CONSTRAINT "FK_3dff34bbd5ed87f7ca1097b2ae4"`,
    );
    await queryRunner.query(`DROP INDEX "job"."IDX_JOBS_DELETED_AT"`);
    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_RECRUITMENT_TIMELINES_DELETED_AT"`,
    );
    await queryRunner.query(`DROP TABLE "job"."job_recruitment_timelines"`);
    await queryRunner.query(`DROP INDEX "job"."IDX_JOB_ADDRESSES_DELETED_AT"`);
    await queryRunner.query(`DROP TABLE "job"."job_addresses"`);
  }
}
