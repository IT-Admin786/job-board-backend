import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateDistrictAddress1787123254052 implements MigrationInterface {
  name = 'UpdateDistrictAddress1787123254052';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_DISTRICT_ADDRESS_DISTRICT_ID_LABEL" ON "school"."district_addresses"  ("district_id", "label") WHERE "label" IS NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "school"."UQ_DISTRICT_ADDRESS_DISTRICT_ID_LABEL"`,
    );
  }
}
