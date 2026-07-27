import { MigrationInterface, QueryRunner } from 'typeorm';

export class UniqueConstraintsStateAndCity1785156546286 implements MigrationInterface {
  name = 'UniqueConstraintsStateAndCity1785156546286';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "common"."states" DROP CONSTRAINT "UQ_fe52f02449eaf27be2b2cb7acda"`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."cities" ADD CONSTRAINT "UQ_COMMON_CITIES_STATE_ID_NAME" UNIQUE ("state_id", "name")`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."states" ADD CONSTRAINT "UQ_COMMON_STATES_COUNTRY_ID_NAME" UNIQUE ("country_id", "name")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "common"."states" DROP CONSTRAINT "UQ_COMMON_STATES_COUNTRY_ID_NAME"`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."cities" DROP CONSTRAINT "UQ_COMMON_CITIES_STATE_ID_NAME"`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."states" ADD CONSTRAINT "UQ_fe52f02449eaf27be2b2cb7acda" UNIQUE ("name")`,
    );
  }
}
