import { MigrationInterface, QueryRunner } from 'typeorm';

export class CertificationsDoesNotExpireColumn1791283835309 implements MigrationInterface {
  name = 'CertificationsDoesNotExpireColumn1791283835309';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" ADD "does_not_expire" boolean`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" ADD "does_not_expire" boolean`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" DROP COLUMN "does_not_expire"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" DROP COLUMN "does_not_expire"`,
    );
  }
}
