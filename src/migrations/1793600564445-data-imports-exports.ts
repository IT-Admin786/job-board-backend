import { MigrationInterface, QueryRunner } from 'typeorm';

export class DataImportsExports1793600564445 implements MigrationInterface {
  name = 'DataImportsExports1793600564445';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "common"."data_exports_type_enum" AS ENUM('contacts')`,
    );
    await queryRunner.query(
      `CREATE TYPE "common"."data_exports_status_enum" AS ENUM('pending', 'processing', 'completed', 'failed')`,
    );
    await queryRunner.query(
      `CREATE TABLE "common"."data_exports" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "data_export_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "type" "common"."data_exports_type_enum" NOT NULL, "file_name" character varying(255) NOT NULL, "filters" jsonb, "status" "common"."data_exports_status_enum" NOT NULL DEFAULT 'pending', "total_rows" integer NOT NULL DEFAULT '0', "failure_reason" text, "exported_by" uuid NOT NULL, "started_at" TIMESTAMP, "finished_at" TIMESTAMP, CONSTRAINT "PK_254d460513609297743d6b6dc0a" PRIMARY KEY ("data_export_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_COMMON_DATA_EXPORTS_DELETED_AT" ON "common"."data_exports"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE TYPE "common"."data_imports_type_enum" AS ENUM('contacts')`,
    );
    await queryRunner.query(
      `CREATE TYPE "common"."data_imports_status_enum" AS ENUM('pending', 'processing', 'completed', 'failed')`,
    );
    await queryRunner.query(
      `CREATE TABLE "common"."data_imports" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "data_import_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "type" "common"."data_imports_type_enum" NOT NULL, "file_name" character varying(255) NOT NULL, "file_hash" character varying(64) NOT NULL, "file_size" integer NOT NULL, "status" "common"."data_imports_status_enum" NOT NULL DEFAULT 'pending', "total_rows" integer NOT NULL DEFAULT '0', "issue_count" integer NOT NULL DEFAULT '0', "summary" jsonb, "issues" jsonb, "failure_reason" text, "imported_by" uuid NOT NULL, "started_at" TIMESTAMP, "finished_at" TIMESTAMP, CONSTRAINT "PK_e7a08dce0b3b2c9887dc067c3fb" PRIMARY KEY ("data_import_id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_COMMON_DATA_IMPORTS_FILE_HASH" ON "common"."data_imports"  ("file_hash") WHERE "status" <> 'failed' AND "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_COMMON_DATA_IMPORTS_DELETED_AT" ON "common"."data_imports"  ("deleted_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."data_exports" ADD CONSTRAINT "FK_57cf92987a97485ac06270de4cd" FOREIGN KEY ("exported_by") REFERENCES "auth"."staffs"("staff_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."data_imports" ADD CONSTRAINT "FK_190151281f3ed54975dc63d95b3" FOREIGN KEY ("imported_by") REFERENCES "auth"."staffs"("staff_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "common"."data_imports" DROP CONSTRAINT "FK_190151281f3ed54975dc63d95b3"`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."data_exports" DROP CONSTRAINT "FK_57cf92987a97485ac06270de4cd"`,
    );
    await queryRunner.query(
      `DROP INDEX "common"."IDX_COMMON_DATA_IMPORTS_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "common"."UQ_COMMON_DATA_IMPORTS_FILE_HASH"`,
    );
    await queryRunner.query(`DROP TABLE "common"."data_imports"`);
    await queryRunner.query(`DROP TYPE "common"."data_imports_status_enum"`);
    await queryRunner.query(`DROP TYPE "common"."data_imports_type_enum"`);
    await queryRunner.query(
      `DROP INDEX "common"."IDX_COMMON_DATA_EXPORTS_DELETED_AT"`,
    );
    await queryRunner.query(`DROP TABLE "common"."data_exports"`);
    await queryRunner.query(`DROP TYPE "common"."data_exports_status_enum"`);
    await queryRunner.query(`DROP TYPE "common"."data_exports_type_enum"`);
  }
}
