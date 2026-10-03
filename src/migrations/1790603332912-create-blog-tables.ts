import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateBlogTables1790603332912 implements MigrationInterface {
  name = 'CreateBlogTables1790603332912';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS blog`);

    // blog.blogs
    await queryRunner.query(
      `CREATE TYPE "blog"."blogs_status_enum" AS ENUM('draft', 'published', 'archived')`,
    );
    await queryRunner.query(
      `CREATE TABLE "blog"."blogs" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "blog_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "title" character varying(255) NOT NULL, "slug" character varying(255) NOT NULL, "content" text NOT NULL, "excerpt" text, "featured_image" text, "meta_title" character varying(255), "meta_description" text, "meta_keywords" text, "author_id" uuid NOT NULL, "status" "blog"."blogs_status_enum" NOT NULL DEFAULT 'draft', "published_at" TIMESTAMP, CONSTRAINT "PK_9728ee7386486ed6752b06983e8" PRIMARY KEY ("blog_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_BLOGS_DELETED_AT" ON "blog"."blogs" ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_BLOGS_STATUS" ON "blog"."blogs" ("status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_BLOGS_AUTHOR_ID" ON "blog"."blogs" ("author_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_BLOGS_SLUG" ON "blog"."blogs" ("slug") WHERE "deleted_at" IS NULL`,
    );

    // blog.blog_likes — composite primary key, no timestamp/soft-delete columns
    await queryRunner.query(
      `CREATE TABLE "blog"."blog_likes" ("blog_id" uuid NOT NULL, "user_id" uuid NOT NULL, CONSTRAINT "PK_da0822f97023308b0d932539b7e" PRIMARY KEY ("blog_id", "user_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_BLOG_LIKES_USER_ID" ON "blog"."blog_likes" ("user_id") `,
    );

    // blog.blog_comments
    await queryRunner.query(
      `CREATE TYPE "blog"."blog_comments_status_enum" AS ENUM('active', 'deleted', 'pending')`,
    );
    await queryRunner.query(
      `CREATE TABLE "blog"."blog_comments" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "blog_comment_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "blog_id" uuid NOT NULL, "user_id" uuid NOT NULL, "parent_comment_id" uuid, "comment" text NOT NULL, "status" "blog"."blog_comments_status_enum" NOT NULL DEFAULT 'active', CONSTRAINT "PK_897cdf448f72979b8350ef39c2c" PRIMARY KEY ("blog_comment_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_BLOG_COMMENTS_DELETED_AT" ON "blog"."blog_comments" ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_BLOG_COMMENTS_BLOG_ID" ON "blog"."blog_comments" ("blog_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_BLOG_COMMENTS_PARENT_COMMENT_ID" ON "blog"."blog_comments" ("parent_comment_id") `,
    );

    // blog.blog_comments_likes — composite primary key, soft delete kept
    await queryRunner.query(
      `CREATE TABLE "blog"."blog_comments_likes" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "blog_comment_id" uuid NOT NULL, "user_id" uuid NOT NULL, CONSTRAINT "PK_c64b671825ce361ac779f86e2f6" PRIMARY KEY ("blog_comment_id", "user_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_BLOG_COMMENTS_LIKES_USER_ID" ON "blog"."blog_comments_likes" ("user_id") `,
    );

    // Foreign keys
    await queryRunner.query(
      `ALTER TABLE "blog"."blogs" ADD CONSTRAINT "FK_b324119dcb71e877cee411f7929" FOREIGN KEY ("author_id") REFERENCES "auth"."staffs"("staff_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_likes" ADD CONSTRAINT "FK_bc3c053e964f753dd07f339db35" FOREIGN KEY ("blog_id") REFERENCES "blog"."blogs"("blog_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_likes" ADD CONSTRAINT "FK_2d57b6a07242ebf8b22d0702cb8" FOREIGN KEY ("user_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_comments" ADD CONSTRAINT "FK_044ee27753221b2b8860f8926c7" FOREIGN KEY ("blog_id") REFERENCES "blog"."blogs"("blog_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_comments" ADD CONSTRAINT "FK_c34a2a0bf1dcc3687871de1ff1e" FOREIGN KEY ("user_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_comments" ADD CONSTRAINT "FK_0e041077240de8e8f2451e4f535" FOREIGN KEY ("parent_comment_id") REFERENCES "blog"."blog_comments"("blog_comment_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_comments_likes" ADD CONSTRAINT "FK_ccf245ab2cb9dc0f5445632a88b" FOREIGN KEY ("blog_comment_id") REFERENCES "blog"."blog_comments"("blog_comment_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_comments_likes" ADD CONSTRAINT "FK_c5c9a6fd1e95f65e29d8685045e" FOREIGN KEY ("user_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_comments_likes" DROP CONSTRAINT "FK_c5c9a6fd1e95f65e29d8685045e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_comments_likes" DROP CONSTRAINT "FK_ccf245ab2cb9dc0f5445632a88b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_comments" DROP CONSTRAINT "FK_0e041077240de8e8f2451e4f535"`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_comments" DROP CONSTRAINT "FK_c34a2a0bf1dcc3687871de1ff1e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_comments" DROP CONSTRAINT "FK_044ee27753221b2b8860f8926c7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_likes" DROP CONSTRAINT "FK_2d57b6a07242ebf8b22d0702cb8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_likes" DROP CONSTRAINT "FK_bc3c053e964f753dd07f339db35"`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blogs" DROP CONSTRAINT "FK_b324119dcb71e877cee411f7929"`,
    );

    await queryRunner.query(
      `DROP INDEX "blog"."IDX_BLOG_COMMENTS_LIKES_USER_ID"`,
    );
    await queryRunner.query(`DROP TABLE "blog"."blog_comments_likes"`);

    await queryRunner.query(
      `DROP INDEX "blog"."IDX_BLOG_COMMENTS_PARENT_COMMENT_ID"`,
    );
    await queryRunner.query(`DROP INDEX "blog"."IDX_BLOG_COMMENTS_BLOG_ID"`);
    await queryRunner.query(`DROP INDEX "blog"."IDX_BLOG_COMMENTS_DELETED_AT"`);
    await queryRunner.query(`DROP TABLE "blog"."blog_comments"`);
    await queryRunner.query(`DROP TYPE "blog"."blog_comments_status_enum"`);

    await queryRunner.query(`DROP INDEX "blog"."IDX_BLOG_LIKES_USER_ID"`);
    await queryRunner.query(`DROP TABLE "blog"."blog_likes"`);

    await queryRunner.query(`DROP INDEX "blog"."UQ_BLOGS_SLUG"`);
    await queryRunner.query(`DROP INDEX "blog"."IDX_BLOGS_AUTHOR_ID"`);
    await queryRunner.query(`DROP INDEX "blog"."IDX_BLOGS_STATUS"`);
    await queryRunner.query(`DROP INDEX "blog"."IDX_BLOGS_DELETED_AT"`);
    await queryRunner.query(`DROP TABLE "blog"."blogs"`);
    await queryRunner.query(`DROP TYPE "blog"."blogs_status_enum"`);

    await queryRunner.query(`DROP SCHEMA blog`);
  }
}
