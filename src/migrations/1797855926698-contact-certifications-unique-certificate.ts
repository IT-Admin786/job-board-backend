import { MigrationInterface, QueryRunner } from 'typeorm';

export class ContactCertificationsUniqueCertificate1797855926698 implements MigrationInterface {
  name = 'ContactCertificationsUniqueCertificate1797855926698';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_ACTIVE_CONTACT_CERTIFICATIONS_CONTACT_AREA_CERTIFICATE" ON "auth"."contact_certifications"  ("contact_id", "certification_area", "certificate_id") WHERE "deleted_at" IS NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "auth"."UQ_ACTIVE_CONTACT_CERTIFICATIONS_CONTACT_AREA_CERTIFICATE"`,
    );
  }
}
