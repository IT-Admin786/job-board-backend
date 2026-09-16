import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobProfileInJobsNotNull1789468415492 implements MigrationInterface {
  name = 'JobProfileInJobsNotNull1789468415492';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP CONSTRAINT "FK_e0257b5aef4089c4926dcf1a717"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ALTER COLUMN "job_profile_id" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD CONSTRAINT "FK_e0257b5aef4089c4926dcf1a717" FOREIGN KEY ("job_profile_id") REFERENCES "job"."job_profiles"("job_profile_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP CONSTRAINT "FK_e0257b5aef4089c4926dcf1a717"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ALTER COLUMN "job_profile_id" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD CONSTRAINT "FK_e0257b5aef4089c4926dcf1a717" FOREIGN KEY ("job_profile_id") REFERENCES "job"."job_profiles"("job_profile_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }
}
