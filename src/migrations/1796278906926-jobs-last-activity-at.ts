import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobsLastActivityAt1796278906926 implements MigrationInterface {
  name = 'JobsLastActivityAt1796278906926';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "last_activity_at" TIMESTAMP`,
    );
    // Existing jobs start from their last change.
    await queryRunner.query(
      `UPDATE "job"."jobs" SET "last_activity_at" = COALESCE("deleted_at", "updated_at", "created_at")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP COLUMN "last_activity_at"`,
    );
  }
}
