import { MigrationInterface, QueryRunner } from 'typeorm';

export class CertificationsCertificationStateUpdate1791011541227 implements MigrationInterface {
  name = 'CertificationsCertificationStateUpdate1791011541227';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" DROP COLUMN "certification_state"`,
    );
    await queryRunner.query(
      `DROP TYPE "job"."job_certifications_certification_state_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" ADD "certification_state" character varying(100)`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" DROP COLUMN "certification_state"`,
    );
    await queryRunner.query(
      `DROP TYPE "auth"."contact_certifications_certification_state_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" ADD "certification_state" character varying(100)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" DROP COLUMN "certification_state"`,
    );
    await queryRunner.query(
      `CREATE TYPE "auth"."contact_certifications_certification_state_enum" AS ENUM('pursuing', 'completed')`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" ADD "certification_state" "auth"."contact_certifications_certification_state_enum" NOT NULL DEFAULT 'completed'`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" DROP COLUMN "certification_state"`,
    );
    await queryRunner.query(
      `CREATE TYPE "job"."job_certifications_certification_state_enum" AS ENUM('pursuing', 'completed')`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" ADD "certification_state" "job"."job_certifications_certification_state_enum" NOT NULL DEFAULT 'completed'`,
    );
  }
}
