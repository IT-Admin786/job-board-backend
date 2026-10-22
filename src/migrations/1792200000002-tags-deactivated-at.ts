import { MigrationInterface, QueryRunner } from 'typeorm';

export class TagsDeactivatedAt1792200000002 implements MigrationInterface {
  name = 'TagsDeactivatedAt1792200000002';

  // Inactive tags are carried over with the migration time as their
  // deactivation date, since when they were deactivated wasn't recorded.
  // tags_status_enum is left in place (unused): a later migration from dev
  // (VerificationTokensAddExpiresAt1792405915236) still alters it.
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "blog"."tags" ADD "deactivated_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `UPDATE "blog"."tags" SET "deactivated_at" = now() WHERE "status" = 'inactive'`,
    );
    await queryRunner.query(`ALTER TABLE "blog"."tags" DROP COLUMN "status"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_TAGS_DEACTIVATED_AT" ON "blog"."tags" ("deactivated_at") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "blog"."IDX_TAGS_DEACTIVATED_AT"`);
    await queryRunner.query(
      `ALTER TABLE "blog"."tags" ADD "status" "blog"."tags_status_enum" NOT NULL DEFAULT 'active'`,
    );
    await queryRunner.query(
      `UPDATE "blog"."tags" SET "status" = 'inactive' WHERE "deactivated_at" IS NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."tags" DROP COLUMN "deactivated_at"`,
    );
  }
}
