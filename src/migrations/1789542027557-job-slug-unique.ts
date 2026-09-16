import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobSlugUnique1789542027557 implements MigrationInterface {
  name = 'JobSlugUnique1789542027557';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_JOBS_SLUG" ON "job"."jobs"  ("slug") WHERE "deleted_at" IS NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "job"."UQ_JOBS_SLUG"`);
  }
}
