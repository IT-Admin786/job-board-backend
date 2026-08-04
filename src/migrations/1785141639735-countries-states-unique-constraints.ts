import { MigrationInterface, QueryRunner } from 'typeorm';

export class CountriesStatesUniqueConstraints1785141639735 implements MigrationInterface {
  name = 'CountriesStatesUniqueConstraints1785141639735';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "common"."states" ADD CONSTRAINT "UQ_fe52f02449eaf27be2b2cb7acda" UNIQUE ("name")`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."states" ADD CONSTRAINT "UQ_b8af4194277281dcfe08be42643" UNIQUE ("code")`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."countries" ADD CONSTRAINT "UQ_fa1376321185575cf2226b1491d" UNIQUE ("name")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "common"."countries" DROP CONSTRAINT "UQ_fa1376321185575cf2226b1491d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."states" DROP CONSTRAINT "UQ_b8af4194277281dcfe08be42643"`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."states" DROP CONSTRAINT "UQ_fe52f02449eaf27be2b2cb7acda"`,
    );
  }
}
