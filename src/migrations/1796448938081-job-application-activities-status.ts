import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobApplicationActivitiesStatus1796448938081 implements MigrationInterface {
  name = 'JobApplicationActivitiesStatus1796448938081';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "job"."job_application_activities_history_status_enum" AS ENUM('draft', 'applied', 'shortlisted', 'hired', 'rejected')`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_activities_history" ADD "status" "job"."job_application_activities_history_status_enum"`,
    );
    // Existing rows: applied activities moved to applied, and status changes
    // name their status in the description ("Moved to Shortlisted").
    await queryRunner.query(
      `UPDATE "job"."job_application_activities_history" SET "status" = 'applied' WHERE "activity_type" = 'applied'`,
    );
    await queryRunner.query(
      `UPDATE "job"."job_application_activities_history" SET "status" = LOWER(SUBSTRING("description" FROM 10))::"job"."job_application_activities_history_status_enum" WHERE "activity_type" = 'status_changed' AND LOWER(SUBSTRING("description" FROM 10)) IN ('applied', 'shortlisted', 'hired', 'rejected') AND "description" LIKE 'Moved to %'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_activities_history" DROP COLUMN "status"`,
    );
    await queryRunner.query(
      `DROP TYPE "job"."job_application_activities_history_status_enum"`,
    );
  }
}
