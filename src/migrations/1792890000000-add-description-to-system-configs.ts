import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDescriptionToSystemConfigs1792890000000 implements MigrationInterface {
  name = 'AddDescriptionToSystemConfigs1792890000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "common"."system_configs" ADD "description" text`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "common"."system_configs" DROP COLUMN "description"`,
    );
  }
}
