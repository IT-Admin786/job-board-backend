import { MigrationInterface, QueryRunner } from 'typeorm';

export class CertificationAreaTypesChanges1785850877691 implements MigrationInterface {
  name = 'CertificationAreaTypesChanges1785850877691';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "common"."certification_area_types" ADD CONSTRAINT "UQ_41ebbf0a966a479bfdf3df86563" UNIQUE ("name")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "common"."certification_area_types" DROP CONSTRAINT "UQ_41ebbf0a966a479bfdf3df86563"`,
    );
  }
}
