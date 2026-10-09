import { MigrationInterface, QueryRunner } from 'typeorm';

// Adds the media library (blog.media) and its assignment to blogs
// (blog.blog_media), then moves every existing blogs.featured_image url into
// it: one media row per distinct url, assigned to each blog using it as its
// featured media. blogs.featured_image itself is left untouched and stays in
// sync with the featured media from now on.
//
// Images embedded in blogs.content html are not migrated: those are free-form
// urls (possibly external or data: urls) that can't be told apart from
// uploads safely, so no media rows are made up for them.
export class CreateBlogMediaTables1791550174587 implements MigrationInterface {
  name = 'CreateBlogMediaTables1791550174587';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // blog.media — file urls are unique among non-deleted media
    await queryRunner.query(
      `CREATE TYPE "blog"."media_media_type_enum" AS ENUM('image', 'video')`,
    );
    await queryRunner.query(
      `CREATE TABLE "blog"."media" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "media_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "file_name" character varying(255) NOT NULL, "file_url" text NOT NULL, "media_type" "blog"."media_media_type_enum" NOT NULL, "mime_type" character varying(255), "file_size" integer, "alt_text" character varying(255), CONSTRAINT "CHK_MEDIA_FILE_SIZE" CHECK ("file_size" >= 0), CONSTRAINT "PK_f955e01e6d5c845037a3082cab8" PRIMARY KEY ("media_id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_MEDIA_FILE_URL" ON "blog"."media" ("file_url") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_MEDIA_DELETED_AT" ON "blog"."media" ("deleted_at") `,
    );

    // blog.blog_media — junction between blogs and media, at most one
    // featured media per blog
    await queryRunner.query(
      `CREATE TYPE "blog"."blog_media_media_role_enum" AS ENUM('featured', 'content')`,
    );
    await queryRunner.query(
      `CREATE TABLE "blog"."blog_media" ("blog_media_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "blog_id" uuid NOT NULL, "media_id" uuid NOT NULL, "media_role" "blog"."blog_media_media_role_enum" NOT NULL DEFAULT 'content', "display_order" integer NOT NULL DEFAULT '0', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), CONSTRAINT "CHK_BLOG_MEDIA_DISPLAY_ORDER" CHECK ("display_order" >= 0), CONSTRAINT "PK_78cd6923fa69c155605daf002c3" PRIMARY KEY ("blog_media_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_BLOG_MEDIA_MEDIA_ID" ON "blog"."blog_media" ("media_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_BLOG_MEDIA_BLOG_ID_FEATURED" ON "blog"."blog_media" ("blog_id") WHERE "media_role" = 'featured'`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_BLOG_MEDIA_BLOG_ID_MEDIA_ID" ON "blog"."blog_media" ("blog_id", "media_id") `,
    );

    // Foreign keys
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_media" ADD CONSTRAINT "FK_86e736c63d287901464728e0b48" FOREIGN KEY ("blog_id") REFERENCES "blog"."blogs"("blog_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_media" ADD CONSTRAINT "FK_2ace200af19bfafcc8949d45a05" FOREIGN KEY ("media_id") REFERENCES "blog"."media"("media_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );

    // Existing featured images → media. Blogs sharing a url share one media
    // row. The file name is the last path segment of the url (falling back
    // to the url itself); mime type and size aren't known, so stay null.
    // Featured images were only ever uploadable as images.
    await queryRunner.query(
      `INSERT INTO "blog"."media" ("file_name", "file_url", "media_type", "created_at") SELECT LEFT(COALESCE(NULLIF(regexp_replace(split_part(b."featured_image", '?', 1), '^.*/', ''), ''), b."featured_image"), 255), b."featured_image", 'image', MIN(b."created_at") FROM "blog"."blogs" b WHERE b."featured_image" IS NOT NULL AND btrim(b."featured_image") <> '' GROUP BY b."featured_image"`,
    );

    // ...assigned as featured media, including to soft-deleted blogs so a
    // restored blog keeps its featured image.
    await queryRunner.query(
      `INSERT INTO "blog"."blog_media" ("blog_id", "media_id", "media_role", "display_order") SELECT b."blog_id", m."media_id", 'featured', 0 FROM "blog"."blogs" b INNER JOIN "blog"."media" m ON m."file_url" = b."featured_image" AND m."deleted_at" IS NULL`,
    );
  }

  // blogs.featured_image was never changed and is kept in sync with the
  // featured media, so blogs keep their featured image. Everything only
  // stored in the new tables — content media assignments, alt text, and
  // media uploaded after this migration — is dropped; uploaded files stay
  // in storage but are no longer referenced.
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_media" DROP CONSTRAINT "FK_2ace200af19bfafcc8949d45a05"`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_media" DROP CONSTRAINT "FK_86e736c63d287901464728e0b48"`,
    );

    await queryRunner.query(
      `DROP INDEX "blog"."UQ_BLOG_MEDIA_BLOG_ID_MEDIA_ID"`,
    );
    await queryRunner.query(
      `DROP INDEX "blog"."UQ_BLOG_MEDIA_BLOG_ID_FEATURED"`,
    );
    await queryRunner.query(`DROP INDEX "blog"."IDX_BLOG_MEDIA_MEDIA_ID"`);
    await queryRunner.query(`DROP TABLE "blog"."blog_media"`);
    await queryRunner.query(`DROP TYPE "blog"."blog_media_media_role_enum"`);

    await queryRunner.query(`DROP INDEX "blog"."IDX_MEDIA_DELETED_AT"`);
    await queryRunner.query(`DROP INDEX "blog"."UQ_MEDIA_FILE_URL"`);
    await queryRunner.query(`DROP TABLE "blog"."media"`);
    await queryRunner.query(`DROP TYPE "blog"."media_media_type_enum"`);
  }
}
