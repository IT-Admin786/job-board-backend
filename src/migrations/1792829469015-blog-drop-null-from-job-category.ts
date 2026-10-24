import { MigrationInterface, QueryRunner } from 'typeorm';

export class BlogDropNullFromJobCategory1792829469015 implements MigrationInterface {
  name = 'BlogDropNullFromJobCategory1792829469015';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "blog"."blogs" DROP CONSTRAINT "FK_BLOGS_JOB_CATEGORY_ID"`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blogs" ALTER COLUMN "job_category_id" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blogs" ADD CONSTRAINT "FK_f99eed451e2fddbdc6db805159c" FOREIGN KEY ("job_category_id") REFERENCES "job"."job-categories"("job_category_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "blog"."blogs" DROP CONSTRAINT "FK_f99eed451e2fddbdc6db805159c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blogs" ALTER COLUMN "job_category_id" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blogs" ADD CONSTRAINT "FK_BLOGS_JOB_CATEGORY_ID" FOREIGN KEY ("job_category_id") REFERENCES "job"."job-categories"("job_category_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }
}
