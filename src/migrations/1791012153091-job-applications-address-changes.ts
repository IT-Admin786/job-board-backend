import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobApplicationsAddressChanges1791012153091 implements MigrationInterface {
  name = 'JobApplicationsAddressChanges1791012153091';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" DROP COLUMN "label"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" ADD "label" character varying(255) NOT NULL`,
    );
  }
}
