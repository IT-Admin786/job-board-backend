import { MigrationInterface, QueryRunner } from 'typeorm';

export class CertificationChanges1791008084016 implements MigrationInterface {
  name = 'CertificationChanges1791008084016';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" DROP COLUMN "certification_area_type"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" DROP COLUMN "grade_level"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" DROP COLUMN "certification_area_type"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" DROP COLUMN "grade_level"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" ADD "certificate_id" character varying(255)`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" ADD "issue_date" date`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" ADD "certificate_id" character varying(255)`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" ADD "issue_date" date`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" DROP CONSTRAINT "FK_3d63490e029a93aa11abdc4eff6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" ALTER COLUMN "certification_area_type_id" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" ADD CONSTRAINT "FK_3d63490e029a93aa11abdc4eff6" FOREIGN KEY ("certification_area_type_id") REFERENCES "common"."certification_area_types"("certification_area_type_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_employment_histories" ADD CONSTRAINT "FK_d651f5b953ae19b043b51e9fa48" FOREIGN KEY ("job_application_id") REFERENCES "job"."job_applications"("job_application_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_employment_histories" ADD CONSTRAINT "FK_a7b613e27b0b59b08232e9f80e5" FOREIGN KEY ("school_id") REFERENCES "school"."schools"("school_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_employment_histories" DROP CONSTRAINT "FK_a7b613e27b0b59b08232e9f80e5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_employment_histories" DROP CONSTRAINT "FK_d651f5b953ae19b043b51e9fa48"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" DROP CONSTRAINT "FK_3d63490e029a93aa11abdc4eff6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" ALTER COLUMN "certification_area_type_id" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" ADD CONSTRAINT "FK_3d63490e029a93aa11abdc4eff6" FOREIGN KEY ("certification_area_type_id") REFERENCES "common"."certification_area_types"("certification_area_type_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" DROP COLUMN "issue_date"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" DROP COLUMN "certificate_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" DROP COLUMN "issue_date"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" DROP COLUMN "certificate_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" ADD "grade_level" character varying(255) NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" ADD "certification_area_type" character varying(255) NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" ADD "grade_level" character varying(255) NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" ADD "certification_area_type" character varying(255) NOT NULL`,
    );
  }
}
