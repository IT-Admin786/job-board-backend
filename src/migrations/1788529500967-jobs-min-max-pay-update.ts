import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobsMinMaxPayUpdate1788529500967 implements MigrationInterface {
  name = 'JobsMinMaxPayUpdate1788529500967';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "job"."jobs" DROP COLUMN "min_pay"`);
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "min_pay" double precision`,
    );
    await queryRunner.query(`ALTER TABLE "job"."jobs" DROP COLUMN "max_pay"`);
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "max_pay" double precision`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "job"."jobs" DROP COLUMN "max_pay"`);
    await queryRunner.query(`ALTER TABLE "job"."jobs" ADD "max_pay" bigint`);
    await queryRunner.query(`ALTER TABLE "job"."jobs" DROP COLUMN "min_pay"`);
    await queryRunner.query(`ALTER TABLE "job"."jobs" ADD "min_pay" bigint`);
  }
}
