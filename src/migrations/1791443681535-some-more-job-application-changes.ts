import { MigrationInterface, QueryRunner } from 'typeorm';

export class SomeMoreJobApplicationChanges1791443681535 implements MigrationInterface {
  name = 'SomeMoreJobApplicationChanges1791443681535';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" RENAME COLUMN "city" TO "address"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_educations" DROP COLUMN "city"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_educations" DROP COLUMN "school_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_educations" ADD "address" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_educations" DROP COLUMN "address"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_educations" ADD "school_id" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_educations" ADD "city" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" RENAME COLUMN "address" TO "city"`,
    );
  }
}
