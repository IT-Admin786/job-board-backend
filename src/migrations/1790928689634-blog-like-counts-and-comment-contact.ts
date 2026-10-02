import { MigrationInterface, QueryRunner } from 'typeorm';

// Replaces the per-user like tables with like_count counters, swaps the
// commenter's user_id for an email/phone pair and moves comments onto a
// moderation status (pending/approved/rejected). Existing likes are folded
// into the counters and commenters' contact details are copied over before
// the old tables/column are dropped.
export class BlogLikeCountsAndCommentContact1790928689634 implements MigrationInterface {
  name = 'BlogLikeCountsAndCommentContact1790928689634';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // blog.blogs.like_count
    await queryRunner.query(
      `ALTER TABLE "blog"."blogs" ADD COLUMN IF NOT EXISTS "like_count" integer NOT NULL DEFAULT 0`,
    );
    if (await queryRunner.hasTable('blog.blog_likes')) {
      await queryRunner.query(
        `UPDATE "blog"."blogs" b SET "like_count" = l."total" FROM (SELECT "blog_id", COUNT(*)::int AS "total" FROM "blog"."blog_likes" GROUP BY "blog_id") l WHERE l."blog_id" = b."blog_id"`,
      );
    }

    // blog.blog_comments.like_count
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_comments" ADD COLUMN IF NOT EXISTS "like_count" integer NOT NULL DEFAULT 0`,
    );
    if (await queryRunner.hasTable('blog.blog_comments_likes')) {
      await queryRunner.query(
        `UPDATE "blog"."blog_comments" c SET "like_count" = l."total" FROM (SELECT "blog_comment_id", COUNT(*)::int AS "total" FROM "blog"."blog_comments_likes" WHERE "deleted_at" IS NULL GROUP BY "blog_comment_id") l WHERE l."blog_comment_id" = c."blog_comment_id"`,
      );
    }

    // blog.blog_comments.email / phone, copied from the commenting contact.
    // Comments whose contact has no email/phone get an empty string, since
    // both columns are required from now on.
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_comments" ADD COLUMN IF NOT EXISTS "email" character varying(255)`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_comments" ADD COLUMN IF NOT EXISTS "phone" character varying(30)`,
    );
    if (await queryRunner.hasColumn('blog.blog_comments', 'user_id')) {
      await queryRunner.query(
        `UPDATE "blog"."blog_comments" c SET "email" = (SELECT e."email" FROM "auth"."emails" e WHERE e."contact_id" = c."user_id" AND e."deleted_at" IS NULL ORDER BY e."verified_at" ASC NULLS LAST, e."created_at" ASC LIMIT 1) WHERE c."email" IS NULL`,
      );
      await queryRunner.query(
        `UPDATE "blog"."blog_comments" c SET "phone" = (SELECT m."mobile" FROM "auth"."mobile_numbers" m WHERE m."contact_id" = c."user_id" AND m."deleted_at" IS NULL ORDER BY m."verified_at" ASC NULLS LAST, m."created_at" ASC LIMIT 1) WHERE c."phone" IS NULL`,
      );

      await queryRunner.query(
        `ALTER TABLE "blog"."blog_comments" DROP CONSTRAINT IF EXISTS "FK_c34a2a0bf1dcc3687871de1ff1e"`,
      );
      await queryRunner.query(
        `ALTER TABLE "blog"."blog_comments" DROP COLUMN "user_id"`,
      );
    }
    await queryRunner.query(
      `UPDATE "blog"."blog_comments" SET "email" = '' WHERE "email" IS NULL`,
    );
    await queryRunner.query(
      `UPDATE "blog"."blog_comments" SET "phone" = '' WHERE "phone" IS NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_comments" ALTER COLUMN "email" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_comments" ALTER COLUMN "phone" SET NOT NULL`,
    );

    // blog.blog_comments.status: active/deleted/pending → pending/approved/
    // rejected. Active comments were publicly visible, so they become
    // approved; deleted ones become rejected and keep their deleted_at.
    await queryRunner.query(
      `ALTER TYPE "blog"."blog_comments_status_enum" RENAME TO "blog_comments_status_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "blog"."blog_comments_status_enum" AS ENUM('pending', 'approved', 'rejected')`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_comments" ALTER COLUMN "status" DROP DEFAULT`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_comments" ALTER COLUMN "status" TYPE "blog"."blog_comments_status_enum" USING (CASE "status"::"text" WHEN 'active' THEN 'approved' WHEN 'deleted' THEN 'rejected' ELSE 'pending' END)::"blog"."blog_comments_status_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_comments" ALTER COLUMN "status" SET DEFAULT 'pending'`,
    );
    await queryRunner.query(`DROP TYPE "blog"."blog_comments_status_enum_old"`);

    // Old like tables — their foreign keys and indexes go with them.
    await queryRunner.query(`DROP TABLE IF EXISTS "blog"."blog_likes"`);
    await queryRunner.query(
      `DROP TABLE IF EXISTS "blog"."blog_comments_likes"`,
    );
  }

  // Individual likes can't be recovered from the counters, so the like tables
  // come back empty. user_id is restored from the comment's email where it
  // matches a contact, and is left nullable for comments that don't.
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "blog"."blog_comments_likes" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "blog_comment_id" uuid NOT NULL, "user_id" uuid NOT NULL, CONSTRAINT "PK_c64b671825ce361ac779f86e2f6" PRIMARY KEY ("blog_comment_id", "user_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_BLOG_COMMENTS_LIKES_USER_ID" ON "blog"."blog_comments_likes" ("user_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_comments_likes" ADD CONSTRAINT "FK_ccf245ab2cb9dc0f5445632a88b" FOREIGN KEY ("blog_comment_id") REFERENCES "blog"."blog_comments"("blog_comment_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_comments_likes" ADD CONSTRAINT "FK_c5c9a6fd1e95f65e29d8685045e" FOREIGN KEY ("user_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `CREATE TABLE "blog"."blog_likes" ("blog_id" uuid NOT NULL, "user_id" uuid NOT NULL, CONSTRAINT "PK_da0822f97023308b0d932539b7e" PRIMARY KEY ("blog_id", "user_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_BLOG_LIKES_USER_ID" ON "blog"."blog_likes" ("user_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_likes" ADD CONSTRAINT "FK_bc3c053e964f753dd07f339db35" FOREIGN KEY ("blog_id") REFERENCES "blog"."blogs"("blog_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_likes" ADD CONSTRAINT "FK_2d57b6a07242ebf8b22d0702cb8" FOREIGN KEY ("user_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `ALTER TYPE "blog"."blog_comments_status_enum" RENAME TO "blog_comments_status_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "blog"."blog_comments_status_enum" AS ENUM('active', 'deleted', 'pending')`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_comments" ALTER COLUMN "status" DROP DEFAULT`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_comments" ALTER COLUMN "status" TYPE "blog"."blog_comments_status_enum" USING (CASE "status"::"text" WHEN 'approved' THEN 'active' WHEN 'rejected' THEN 'deleted' ELSE 'pending' END)::"blog"."blog_comments_status_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_comments" ALTER COLUMN "status" SET DEFAULT 'active'`,
    );
    await queryRunner.query(`DROP TYPE "blog"."blog_comments_status_enum_old"`);

    await queryRunner.query(
      `ALTER TABLE "blog"."blog_comments" ADD "user_id" uuid`,
    );
    await queryRunner.query(
      `UPDATE "blog"."blog_comments" c SET "user_id" = e."contact_id" FROM "auth"."emails" e WHERE e."email" = c."email" AND e."deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_comments" ADD CONSTRAINT "FK_c34a2a0bf1dcc3687871de1ff1e" FOREIGN KEY ("user_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `ALTER TABLE "blog"."blog_comments" DROP COLUMN "phone"`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_comments" DROP COLUMN "email"`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_comments" DROP COLUMN "like_count"`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blogs" DROP COLUMN "like_count"`,
    );
  }
}
