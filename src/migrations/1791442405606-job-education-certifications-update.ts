import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobEducationCertificationsUpdate1791442405606 implements MigrationInterface {
  name = 'JobEducationCertificationsUpdate1791442405606';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" RENAME COLUMN "certification_state" TO "address"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" RENAME COLUMN "certification_state" TO "address"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" DROP COLUMN "attended_from"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" DROP COLUMN "attended_to"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" DROP COLUMN "major"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_educations" DROP COLUMN "attended_from"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_educations" DROP COLUMN "attended_to"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_educations" DROP COLUMN "major"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" DROP COLUMN "address"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" ADD "address" character varying(255)`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" DROP COLUMN "address"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" ADD "address" character varying(255)`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" ALTER COLUMN "degree" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" ALTER COLUMN "gpa" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_educations" ALTER COLUMN "degree" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_educations" ALTER COLUMN "gpa" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_educations" ALTER COLUMN "gpa" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_educations" ALTER COLUMN "degree" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" ALTER COLUMN "gpa" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" ALTER COLUMN "degree" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" DROP COLUMN "address"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" ADD "address" character varying(100)`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" DROP COLUMN "address"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" ADD "address" character varying(100)`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_educations" ADD "major" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_educations" ADD "attended_to" date`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_educations" ADD "attended_from" date NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" ADD "major" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" ADD "attended_to" date`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" ADD "attended_from" date NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" RENAME COLUMN "address" TO "certification_state"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" RENAME COLUMN "address" TO "certification_state"`,
    );
  }
}
