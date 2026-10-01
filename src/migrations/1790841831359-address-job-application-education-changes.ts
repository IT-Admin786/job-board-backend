import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddressJobApplicationEducationChanges1790841831359 implements MigrationInterface {
  name = 'AddressJobApplicationEducationChanges1790841831359';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" DROP COLUMN "semester_credit_hours_earned"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_educations" DROP COLUMN "semester_credit_hours_earned"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_educations" ADD "semester_credit_hours_earned" numeric`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" ADD "semester_credit_hours_earned" numeric`,
    );
  }
}
