import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSchema1784206440000 implements MigrationInterface {
  name = 'CreateSchema1784206440000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS common`);
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS auth`);
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS school`);
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS job`);
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS subscription`);
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS payment`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP SCHEMA common`);
    await queryRunner.query(`DROP SCHEMA auth`);
    await queryRunner.query(`DROP SCHEMA school`);
    await queryRunner.query(`DROP SCHEMA job`);
    await queryRunner.query(`DROP SCHEMA subscription`);
    await queryRunner.query(`DROP SCHEMA payment`);
  }
}
