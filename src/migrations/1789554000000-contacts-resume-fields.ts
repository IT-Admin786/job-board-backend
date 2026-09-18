import { MigrationInterface, QueryRunner } from 'typeorm';

export class ContactsResumeFields1789554000000 implements MigrationInterface {
  name = 'ContactsResumeFields1789554000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Resume-parsed candidate field with nowhere to land on Contact today
    // (mirrors job_applications.linkedin_url). Address fields
    // (city/state/country/postal_code) deliberately do NOT get equivalent
    // columns here — that data belongs on ContactAddressEntity (see
    // ContactAddressesService.syncResumeAddress), never duplicated onto
    // Contact.
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD "linkedin_url" text`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP COLUMN "linkedin_url"`,
    );
  }
}
