import { MigrationInterface, QueryRunner } from 'typeorm';

export class CertificationsCertificationAreaIdNullable1791011135099 implements MigrationInterface {
  name = 'CertificationsCertificationAreaIdNullable1791011135099';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" DROP CONSTRAINT "FK_e09e254c1a3c8018345ed7a53ef"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" ALTER COLUMN "certification_area_id" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" DROP CONSTRAINT "FK_855c72e162b979a099fd01e9323"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" ALTER COLUMN "certification_area_id" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" ADD CONSTRAINT "FK_e09e254c1a3c8018345ed7a53ef" FOREIGN KEY ("certification_area_id") REFERENCES "common"."certification_areas"("certification_area_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" ADD CONSTRAINT "FK_855c72e162b979a099fd01e9323" FOREIGN KEY ("certification_area_id") REFERENCES "common"."certification_areas"("certification_area_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" DROP CONSTRAINT "FK_855c72e162b979a099fd01e9323"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" DROP CONSTRAINT "FK_e09e254c1a3c8018345ed7a53ef"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" ALTER COLUMN "certification_area_id" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" ADD CONSTRAINT "FK_855c72e162b979a099fd01e9323" FOREIGN KEY ("certification_area_id") REFERENCES "common"."certification_areas"("certification_area_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" ALTER COLUMN "certification_area_id" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" ADD CONSTRAINT "FK_e09e254c1a3c8018345ed7a53ef" FOREIGN KEY ("certification_area_id") REFERENCES "common"."certification_areas"("certification_area_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }
}
