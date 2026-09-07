import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobsSlugUpdate1788766248753 implements MigrationInterface {
  name = 'JobsSlugUpdate1788766248753';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "slug" character varying(255) NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "job"."jobs" DROP COLUMN "slug"`);
  }
}
