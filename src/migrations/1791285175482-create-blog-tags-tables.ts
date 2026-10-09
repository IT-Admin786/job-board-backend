import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateBlogTagsTables1791285175482 implements MigrationInterface {
  name = 'CreateBlogTagsTables1791285175482';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // blog.tags — names are unique among non-deleted tags
    await queryRunner.query(
      `CREATE TYPE "blog"."tags_status_enum" AS ENUM('active', 'inactive')`,
    );
    await queryRunner.query(
      `CREATE TABLE "blog"."tags" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "tag_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(100) NOT NULL, "status" "blog"."tags_status_enum" NOT NULL DEFAULT 'active', CONSTRAINT "PK_06a35221325edeb80ad2ec1ff85" PRIMARY KEY ("tag_id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_TAGS_NAME" ON "blog"."tags" ("name") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_TAGS_DELETED_AT" ON "blog"."tags" ("deleted_at") `,
    );

    // blog.blog_tags — junction between blogs and tags
    await queryRunner.query(
      `CREATE TABLE "blog"."blog_tags" ("blog_tag_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "blog_id" uuid NOT NULL, "tag_id" uuid NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_9d654511020c305e821639db325" PRIMARY KEY ("blog_tag_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_BLOG_TAGS_TAG_ID" ON "blog"."blog_tags" ("tag_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_BLOG_TAGS_BLOG_ID_TAG_ID" ON "blog"."blog_tags" ("blog_id", "tag_id") `,
    );

    // Foreign keys
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_tags" ADD CONSTRAINT "FK_20ce3565a4dda1ce7a3e8104f2a" FOREIGN KEY ("blog_id") REFERENCES "blog"."blogs"("blog_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_tags" ADD CONSTRAINT "FK_7d8cc813269fa2a0ec3f8571876" FOREIGN KEY ("tag_id") REFERENCES "blog"."tags"("tag_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_tags" DROP CONSTRAINT "FK_7d8cc813269fa2a0ec3f8571876"`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blog_tags" DROP CONSTRAINT "FK_20ce3565a4dda1ce7a3e8104f2a"`,
    );

    await queryRunner.query(`DROP INDEX "blog"."UQ_BLOG_TAGS_BLOG_ID_TAG_ID"`);
    await queryRunner.query(`DROP INDEX "blog"."IDX_BLOG_TAGS_TAG_ID"`);
    await queryRunner.query(`DROP TABLE "blog"."blog_tags"`);

    await queryRunner.query(`DROP INDEX "blog"."IDX_TAGS_DELETED_AT"`);
    await queryRunner.query(`DROP INDEX "blog"."UQ_TAGS_NAME"`);
    await queryRunner.query(`DROP TABLE "blog"."tags"`);
    await queryRunner.query(`DROP TYPE "blog"."tags_status_enum"`);
  }
}
