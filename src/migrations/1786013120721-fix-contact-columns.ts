import { MigrationInterface, QueryRunner } from 'typeorm';

export class FixContactColumns1786013120721 implements MigrationInterface {
  name = 'FixContactColumns1786013120721';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ALTER COLUMN "last_logged_at" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ALTER COLUMN "last_logged_at" SET NOT NULL`,
    );
  }
}
