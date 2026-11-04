import { MigrationInterface, QueryRunner } from 'typeorm';

export class DataImportResultFiles1793776548533 implements MigrationInterface {
  name = 'DataImportResultFiles1793776548533';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "common"."data_imports" ADD "imported_rows" integer NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."data_imports" ADD "error_rows" integer NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."data_imports" ADD "imported_file" bytea`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."data_imports" ADD "error_file" bytea`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "common"."data_imports" DROP COLUMN "error_file"`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."data_imports" DROP COLUMN "imported_file"`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."data_imports" DROP COLUMN "error_rows"`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."data_imports" DROP COLUMN "imported_rows"`,
    );
  }
}
