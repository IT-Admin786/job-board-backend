import { MigrationInterface, QueryRunner } from 'typeorm';

export class DataImportResultFileUrls1793783019308 implements MigrationInterface {
  name = 'DataImportResultFileUrls1793783019308';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "common"."data_imports" DROP COLUMN "imported_file"`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."data_imports" DROP COLUMN "error_file"`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."data_imports" ADD "imported_file_url" text`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."data_imports" ADD "error_file_url" text`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "common"."data_imports" DROP COLUMN "error_file_url"`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."data_imports" DROP COLUMN "imported_file_url"`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."data_imports" ADD "error_file" bytea`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."data_imports" ADD "imported_file" bytea`,
    );
  }
}
