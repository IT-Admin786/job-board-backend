import { MigrationInterface, QueryRunner } from 'typeorm';

export class DropBlogStatusAuthorIndexes1792200000001 implements MigrationInterface {
  name = 'DropBlogStatusAuthorIndexes1792200000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "blog"."IDX_BLOGS_AUTHOR_ID"`);
    await queryRunner.query(`DROP INDEX "blog"."IDX_BLOGS_STATUS"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE INDEX "IDX_BLOGS_STATUS" ON "blog"."blogs" ("status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_BLOGS_AUTHOR_ID" ON "blog"."blogs" ("author_id") `,
    );
  }
}
