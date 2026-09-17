import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobApplicationsJobIdForeignKey1789551000000 implements MigrationInterface {
  name = 'JobApplicationsJobIdForeignKey1789551000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // job_applications.job_id has never had a foreign key to jobs.job_id.
    // Some existing rows may reference a job_id that no longer exists (e.g.
    // seed data left behind by a jobs reseed) — deciding what to do with
    // those is a data decision, not something this migration should make
    // silently, so it refuses to run if any exist rather than deleting rows.
    const [{ count }] = (await queryRunner.query(
      `SELECT COUNT(*) FROM "job"."job_applications" ja
       WHERE NOT EXISTS (
         SELECT 1 FROM "job"."jobs" j WHERE j."job_id" = ja."job_id"
       )`,
    )) as [{ count: string }];

    if (Number(count) > 0) {
      throw new Error(
        `Cannot add a foreign key on job_applications.job_id: ${count} row(s) reference a job_id that does not exist in job.jobs. ` +
          'Resolve them manually (delete the row or fix the job_id) before re-running this migration.',
      );
    }

    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ADD CONSTRAINT "FK_job_applications_job_id" FOREIGN KEY ("job_id") REFERENCES "job"."jobs"("job_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" DROP CONSTRAINT "FK_job_applications_job_id"`,
    );
  }
}
