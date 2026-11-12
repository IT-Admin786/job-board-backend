import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobProfileCategoryNotNull1794292862542 implements MigrationInterface {
  name = 'JobProfileCategoryNotNull1794292862542';

  // Gives every profile without a category the one its jobs use most, falling
  // back to the first active category by name for profiles with no jobs.
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "job"."job_profiles" AS "profile"
       SET "job_category_id" = "usage"."job_category_id"
       FROM (
         SELECT DISTINCT ON ("job_profile_id") "job_profile_id", "job_category_id"
         FROM "job"."jobs"
         WHERE "job_profile_id" IS NOT NULL
         GROUP BY "job_profile_id", "job_category_id"
         ORDER BY "job_profile_id", COUNT(*) DESC, "job_category_id"
       ) AS "usage"
       WHERE "profile"."job_profile_id" = "usage"."job_profile_id"
         AND "profile"."job_category_id" IS NULL`,
    );
    await queryRunner.query(
      `UPDATE "job"."job_profiles"
       SET "job_category_id" = (
         SELECT "job_category_id" FROM "job"."job-categories"
         WHERE "deleted_at" IS NULL
         ORDER BY ("deactivated_at" IS NOT NULL), "name"
         LIMIT 1
       )
       WHERE "job_category_id" IS NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_profiles" ALTER COLUMN "job_category_id" SET NOT NULL`,
    );
  }

  // The backfilled categories are kept; only the constraint is lifted.
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_profiles" ALTER COLUMN "job_category_id" DROP NOT NULL`,
    );
  }
}
