import { MigrationInterface, QueryRunner } from 'typeorm';

export class CertificationsExpirationNullable1791281836166 implements MigrationInterface {
  name = 'CertificationsExpirationNullable1791281836166';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" ALTER COLUMN "expiration_date" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" ALTER COLUMN "expiration_date" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" ALTER COLUMN "expiration_date" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" ALTER COLUMN "expiration_date" SET NOT NULL`,
    );
  }
}
