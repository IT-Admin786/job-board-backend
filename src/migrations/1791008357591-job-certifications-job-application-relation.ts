import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobCertificationsJobApplicationRelation1791008357591 implements MigrationInterface {
  name = 'JobCertificationsJobApplicationRelation1791008357591';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" DROP CONSTRAINT "FK_44ce15834cce71bc4a50deb07e1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" ALTER COLUMN "certification_area_type_id" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" ADD CONSTRAINT "FK_4a9f1bf7647f5dc91000ae897b6" FOREIGN KEY ("job_application_id") REFERENCES "job"."job_applications"("job_application_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" ADD CONSTRAINT "FK_44ce15834cce71bc4a50deb07e1" FOREIGN KEY ("certification_area_type_id") REFERENCES "common"."certification_area_types"("certification_area_type_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" DROP CONSTRAINT "FK_44ce15834cce71bc4a50deb07e1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" DROP CONSTRAINT "FK_4a9f1bf7647f5dc91000ae897b6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" ALTER COLUMN "certification_area_type_id" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" ADD CONSTRAINT "FK_44ce15834cce71bc4a50deb07e1" FOREIGN KEY ("certification_area_type_id") REFERENCES "common"."certification_area_types"("certification_area_type_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }
}
