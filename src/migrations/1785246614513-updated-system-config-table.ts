import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdatedSystemConfigTable1785246614513 implements MigrationInterface {
  name = 'UpdatedSystemConfigTable1785246614513';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" DROP CONSTRAINT "FK_29fef0d3138a2a7c2b7ae70e8a7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" DROP CONSTRAINT "FK_8a181f048dbbaa90e289722cbd8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."system_configs" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."system_configs" ADD "updated_at" TIMESTAMP DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."system_configs" ADD "deleted_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."system_configs" DROP COLUMN "input_type"`,
    );
    await queryRunner.query(
      `CREATE TYPE "common"."system_configs_input_type_enum" AS ENUM('string', 'number', 'boolean')`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."system_configs" ADD "input_type" "common"."system_configs_input_type_enum" NOT NULL DEFAULT 'string'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "common"."system_configs" DROP COLUMN "input_type"`,
    );
    await queryRunner.query(
      `DROP TYPE "common"."system_configs_input_type_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."system_configs" ADD "input_type" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."system_configs" DROP COLUMN "deleted_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."system_configs" DROP COLUMN "updated_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."system_configs" DROP COLUMN "created_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" ADD CONSTRAINT "FK_8a181f048dbbaa90e289722cbd8" FOREIGN KEY ("school_type_id") REFERENCES "common"."school_types"("school_type_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" ADD CONSTRAINT "FK_29fef0d3138a2a7c2b7ae70e8a7" FOREIGN KEY ("school_id") REFERENCES "school"."schools"("school_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }
}
