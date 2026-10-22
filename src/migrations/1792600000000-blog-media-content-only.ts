import { MigrationInterface, QueryRunner } from 'typeorm';

export class BlogMediaContentOnly1792600000000 implements MigrationInterface {
  name = 'BlogMediaContentOnly1792600000000';

  // The featured image now lives only in blogs.featured_image, which was
  // always kept in sync, so the featured rows can go without losing it.
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "blog"."blog_media" WHERE "media_role" = 'featured'`,
    );
    await queryRunner.query(
      `DROP INDEX "blog"."UQ_BLOG_MEDIA_BLOG_ID_FEATURED"`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_media" DROP CONSTRAINT "CHK_BLOG_MEDIA_DISPLAY_ORDER"`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_media" DROP COLUMN "display_order"`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_media" DROP COLUMN "media_role"`,
    );
    await queryRunner.query(`DROP TYPE "blog"."blog_media_media_role_enum"`);
  }

  // Content media come back in an arbitrary order (all display_order 0), and
  // featured rows are restored only for featured images that are in the
  // media library.
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "blog"."blog_media_media_role_enum" AS ENUM('featured', 'content')`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_media" ADD "media_role" "blog"."blog_media_media_role_enum" NOT NULL DEFAULT 'content'`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_media" ADD "display_order" integer NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_media" ADD CONSTRAINT "CHK_BLOG_MEDIA_DISPLAY_ORDER" CHECK ("display_order" >= 0)`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_BLOG_MEDIA_BLOG_ID_FEATURED" ON "blog"."blog_media" ("blog_id") WHERE "media_role" = 'featured'`,
    );
    await queryRunner.query(
      `INSERT INTO "blog"."blog_media" ("blog_id", "media_id", "media_role", "display_order") SELECT DISTINCT ON (b."blog_id") b."blog_id", m."media_id", 'featured', 0 FROM "blog"."blogs" b INNER JOIN "blog"."media" m ON m."file_url" = b."featured_image" AND m."deleted_at" IS NULL WHERE NOT EXISTS (SELECT 1 FROM "blog"."blog_media" bm WHERE bm."blog_id" = b."blog_id" AND bm."media_id" = m."media_id") ORDER BY b."blog_id", m."created_at"`,
    );
  }
}
