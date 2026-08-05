import { MigrationInterface, QueryRunner } from 'typeorm';

export class CertificationAreasChanges1785917271796 implements MigrationInterface {
  name = 'CertificationAreasChanges1785917271796';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "common"."certification_areas" ADD CONSTRAINT "UQ_407f09fd890078a7e6b981de33e" UNIQUE ("name")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "common"."certification_areas" DROP CONSTRAINT "UQ_407f09fd890078a7e6b981de33e"`,
    );
  }
}
