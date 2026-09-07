import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobCategoryTable1787988722226 implements MigrationInterface {
  name = 'JobCategoryTable1787988722226';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "job"."job-categories" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "job_category_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(100) NOT NULL, "deactivated_at" TIMESTAMP, CONSTRAINT "UQ_906fd4f192d21b22aa46fcf438f" UNIQUE ("name"), CONSTRAINT "PK_a071758884d01273b79aac7b07f" PRIMARY KEY ("job_category_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_CATEGORIES_DELETED_AT" ON "job"."job-categories"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_CATEGORIES_DEACTIVATED_AT" ON "job"."job-categories"  ("deactivated_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "job_category_id" uuid NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD CONSTRAINT "FK_c0ce6de6b286a740ded60923c1f" FOREIGN KEY ("job_category_id") REFERENCES "job"."job-categories"("job_category_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP CONSTRAINT "FK_c0ce6de6b286a740ded60923c1f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP COLUMN "job_category_id"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_CATEGORIES_DEACTIVATED_AT"`,
    );
    await queryRunner.query(`DROP INDEX "job"."IDX_JOB_CATEGORIES_DELETED_AT"`);
    await queryRunner.query(`DROP TABLE "job"."job-categories"`);
  }
}
