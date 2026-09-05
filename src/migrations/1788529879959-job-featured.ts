import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobFeatured1788529879959 implements MigrationInterface {
  name = 'JobFeatured1788529879959';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "featured" boolean NOT NULL DEFAULT false`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "job"."jobs" DROP COLUMN "featured"`);
  }
}
