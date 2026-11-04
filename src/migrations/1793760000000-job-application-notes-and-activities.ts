import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobApplicationNotesAndActivities1793760000000 implements MigrationInterface {
  name = 'JobApplicationNotesAndActivities1793760000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "job"."job_application_notes" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "job_application_note_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "job_application_id" uuid NOT NULL, "note" text NOT NULL, "created_by" uuid NOT NULL, "updated_by" uuid, CONSTRAINT "PK_ee761b64d5777e029cacf886a3a" PRIMARY KEY ("job_application_note_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_APPLICATION_NOTES_DELETED_AT" ON "job"."job_application_notes" ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_APPLICATION_NOTES_JOB_APPLICATION_ID_CREATED_AT" ON "job"."job_application_notes" ("job_application_id", "created_at") `,
    );
    await queryRunner.query(
      `CREATE TYPE "job"."job_application_activities_activity_type_enum" AS ENUM('applied', 'status_changed', 'reviewed', 'note_added', 'note_updated', 'note_deleted')`,
    );
    await queryRunner.query(
      `CREATE TABLE "job"."job_application_activities" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "job_application_activity_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "job_application_id" uuid NOT NULL, "activity_type" "job"."job_application_activities_activity_type_enum" NOT NULL, "description" character varying(255) NOT NULL, "performed_by" uuid, "metadata" jsonb, CONSTRAINT "PK_76b349ff7e087f96dfb09064a48" PRIMARY KEY ("job_application_activity_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_APPLICATION_ACTIVITIES_DELETED_AT" ON "job"."job_application_activities" ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_APPLICATION_ACTIVITIES_JOB_APPLICATION_ID_CREATED_AT" ON "job"."job_application_activities" ("job_application_id", "created_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_notes" ADD CONSTRAINT "FK_77e6788bfb56d8bfe045377cc19" FOREIGN KEY ("job_application_id") REFERENCES "job"."job_applications"("job_application_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_notes" ADD CONSTRAINT "FK_1ae205eaa189aae3ef6c3a30e18" FOREIGN KEY ("created_by") REFERENCES "auth"."contacts"("contact_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_notes" ADD CONSTRAINT "FK_c3848f0578464d1cb3f617d3764" FOREIGN KEY ("updated_by") REFERENCES "auth"."contacts"("contact_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_activities" ADD CONSTRAINT "FK_599c29abeb21fd35d32c2a4a1d0" FOREIGN KEY ("job_application_id") REFERENCES "job"."job_applications"("job_application_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_activities" ADD CONSTRAINT "FK_cf51580262bc68543749c2e0107" FOREIGN KEY ("performed_by") REFERENCES "auth"."contacts"("contact_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_activities" DROP CONSTRAINT "FK_cf51580262bc68543749c2e0107"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_activities" DROP CONSTRAINT "FK_599c29abeb21fd35d32c2a4a1d0"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_notes" DROP CONSTRAINT "FK_c3848f0578464d1cb3f617d3764"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_notes" DROP CONSTRAINT "FK_1ae205eaa189aae3ef6c3a30e18"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_notes" DROP CONSTRAINT "FK_77e6788bfb56d8bfe045377cc19"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_APPLICATION_ACTIVITIES_JOB_APPLICATION_ID_CREATED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_APPLICATION_ACTIVITIES_DELETED_AT"`,
    );
    await queryRunner.query(`DROP TABLE "job"."job_application_activities"`);
    await queryRunner.query(
      `DROP TYPE "job"."job_application_activities_activity_type_enum"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_APPLICATION_NOTES_JOB_APPLICATION_ID_CREATED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_APPLICATION_NOTES_DELETED_AT"`,
    );
    await queryRunner.query(`DROP TABLE "job"."job_application_notes"`);
  }
}
