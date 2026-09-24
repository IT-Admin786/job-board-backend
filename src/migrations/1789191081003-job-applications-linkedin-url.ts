import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobApplicationsLinkedinUrl1789191081003 implements MigrationInterface {
  name = 'JobApplicationsLinkedinUrl1789191081003';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ADD "linkedin_url" text`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" DROP COLUMN "linkedin_url"`,
    );
  }
}
