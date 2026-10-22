import { MigrationInterface, QueryRunner } from 'typeorm';

export class BlogJobCategory1792200000000 implements MigrationInterface {
  name = 'BlogJobCategory1792200000000';

  // Nullable, so existing blogs are left without a job category.
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "blog"."blogs" ADD "job_category_id" uuid`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_BLOGS_JOB_CATEGORY_ID" ON "blog"."blogs" ("job_category_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blogs" ADD CONSTRAINT "FK_BLOGS_JOB_CATEGORY_ID" FOREIGN KEY ("job_category_id") REFERENCES "job"."job-categories"("job_category_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "blog"."blogs" DROP CONSTRAINT "FK_BLOGS_JOB_CATEGORY_ID"`,
    );
    await queryRunner.query(`DROP INDEX "blog"."IDX_BLOGS_JOB_CATEGORY_ID"`);
    await queryRunner.query(
      `ALTER TABLE "blog"."blogs" DROP COLUMN "job_category_id"`,
    );
  }
}
