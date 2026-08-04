import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSystemConfigsAndAddedIndexs1784725007706 implements MigrationInterface {
  name = 'CreateSystemConfigsAndAddedIndexs1784725007706';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "common"."system_configs" ("system_config_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "config_key" character varying(255) NOT NULL, "config_value" character varying(255) NOT NULL, "input_type" character varying NOT NULL, "is_system_defined" boolean NOT NULL DEFAULT false, "deactivated_at" TIMESTAMP, CONSTRAINT "UQ_8430d4ebdc1faef3d3eeef36e87" UNIQUE ("config_key"), CONSTRAINT "PK_b5f9018384f23bd322aafc6533b" PRIMARY KEY ("system_config_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_COMMON_COUNTRIES_DELETED_AT" ON "common"."countries"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_COMMON_STATES_DELETED_AT" ON "common"."states"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_COMMON_CITIES_DELETED_AT" ON "common"."cities"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_SCHOOL_SCHOOLS_DELETED_AT" ON "school"."schools"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_SCHOOL_DISTRICTS_DELETED_AT" ON "school"."districts"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_SCHOOL_DISTRICT_ADDRESSES_DELETED_AT" ON "school"."district_addresses"  ("deleted_at") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "school"."IDX_SCHOOL_DISTRICT_ADDRESSES_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "school"."IDX_SCHOOL_DISTRICTS_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "school"."IDX_SCHOOL_SCHOOLS_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "common"."IDX_COMMON_CITIES_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "common"."IDX_COMMON_STATES_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "common"."IDX_COMMON_COUNTRIES_DELETED_AT"`,
    );
    await queryRunner.query(`DROP TABLE "common"."system_configs"`);
  }
}
