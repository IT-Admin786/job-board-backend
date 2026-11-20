import { MigrationInterface, QueryRunner } from 'typeorm';

export class SchoolsCreatedBy1795176440554 implements MigrationInterface {
  name = 'SchoolsCreatedBy1795176440554';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "school"."schools" ADD "created_by" uuid`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "school"."schools" DROP COLUMN "created_by"`,
    );
  }
}
