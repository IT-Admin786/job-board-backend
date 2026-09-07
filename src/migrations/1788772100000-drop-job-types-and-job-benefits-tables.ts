import { MigrationInterface, QueryRunner } from 'typeorm';

export class DropJobTypesAndJobBenefitsTables1788772100000 implements MigrationInterface {
  name = 'DropJobTypesAndJobBenefitsTables1788772100000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "job"."job_types"`);
    await queryRunner.query(`DROP TABLE "job"."job_benefits"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "job"."job_benefits" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "job_benefit_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "job_id" uuid NOT NULL, "benefit_id" uuid NOT NULL, "name" character varying(255) NOT NULL, CONSTRAINT "UQ_886027ba62e6f508540558daa7c" UNIQUE ("name"), CONSTRAINT "PK_ea3e9fb8278d997b6f244aadb7c" PRIMARY KEY ("job_benefit_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_JOB_BENEFITS_DELETED_AT" ON "job"."job_benefits" ("deleted_at")`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_benefits" ADD CONSTRAINT "FK_3dff34bbd5ed87f7ca1097b2ae4" FOREIGN KEY ("job_id") REFERENCES "job"."jobs"("job_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_benefits" ADD CONSTRAINT "FK_fca8e61e5f019b4b0d1c829f512" FOREIGN KEY ("benefit_id") REFERENCES "job"."benefits"("benefit_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `CREATE TABLE "job"."job_types" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "job_type_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "job_id" uuid NOT NULL, "type_id" uuid NOT NULL, "name" character varying(255) NOT NULL, CONSTRAINT "UQ_e7b3320f76c8a9f4e73dbb191d7" UNIQUE ("name"), CONSTRAINT "PK_83bd24ce8e44970bad70a330e8b" PRIMARY KEY ("job_type_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_JOB_TYPES_DELETED_AT" ON "job"."job_types" ("deleted_at")`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_types" ADD CONSTRAINT "FK_b0a69bab5ab0954c3535dc76e67" FOREIGN KEY ("job_id") REFERENCES "job"."jobs"("job_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_types" ADD CONSTRAINT "FK_dfaeda15a8dd2df86b8de4e9adb" FOREIGN KEY ("type_id") REFERENCES "job"."types"("type_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }
}
