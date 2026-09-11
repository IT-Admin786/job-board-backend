import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobCategoryProfileUrl1789044485901 implements MigrationInterface {
  name = 'JobCategoryProfileUrl1789044485901';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job-categories" ADD "image_url" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job-categories" DROP COLUMN "image_url"`,
    );
  }
}
