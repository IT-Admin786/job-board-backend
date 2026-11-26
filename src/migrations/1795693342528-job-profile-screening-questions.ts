import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobProfileScreeningQuestions1795693342528 implements MigrationInterface {
  name = 'JobProfileScreeningQuestions1795693342528';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "job"."job_profile_screening_questions" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "job_profile_screening_question_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "screening_question_id" uuid NOT NULL, "job_profile_id" uuid NOT NULL, "deal_breaker" boolean NOT NULL DEFAULT false, "is_required" boolean NOT NULL DEFAULT false, "deactivated_at" TIMESTAMP, CONSTRAINT "PK_JOB_PROFILE_SCREENING_QUESTIONS" PRIMARY KEY ("job_profile_screening_question_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_PROFILE_SCREENING_QUESTIONS_DEACTIVATED_AT" ON "job"."job_profile_screening_questions" ("deactivated_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_PROFILE_SCREENING_QUESTIONS_DELETED_AT" ON "job"."job_profile_screening_questions" ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_JOB_PROFILE_SCREENING_QUESTIONS" ON "job"."job_profile_screening_questions" ("job_profile_id", "screening_question_id") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_profile_screening_questions" ADD CONSTRAINT "FK_JOB_PROFILE_SCREENING_QUESTIONS_JOB_PROFILE" FOREIGN KEY ("job_profile_id") REFERENCES "job"."job_profiles"("job_profile_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_profile_screening_questions" DROP CONSTRAINT "FK_JOB_PROFILE_SCREENING_QUESTIONS_JOB_PROFILE"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."UQ_JOB_PROFILE_SCREENING_QUESTIONS"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_PROFILE_SCREENING_QUESTIONS_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_PROFILE_SCREENING_QUESTIONS_DEACTIVATED_AT"`,
    );
    await queryRunner.query(
      `DROP TABLE "job"."job_profile_screening_questions"`,
    );
  }
}
