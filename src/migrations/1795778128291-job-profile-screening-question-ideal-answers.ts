import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobProfileScreeningQuestionIdealAnswers1795778128291 implements MigrationInterface {
  name = 'JobProfileScreeningQuestionIdealAnswers1795778128291';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "job"."job_profile_screening_question_ideal_answers" ("job_profile_screening_question_ideal_answer_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "job_profile_screening_question_id" uuid NOT NULL, "ideal_answer" character varying(255) NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), CONSTRAINT "PK_f7b4af0fa70fc830bd01c93f77c" PRIMARY KEY ("job_profile_screening_question_ideal_answer_id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_JOB_PROFILE_SCREENING_QUESTION_IDEAL_ANSWERS" ON "job"."job_profile_screening_question_ideal_answers"  ("job_profile_screening_question_id", "ideal_answer") `,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_profile_screening_question_ideal_answers" ADD CONSTRAINT "FK_688f33910a55bdf1889c605279c" FOREIGN KEY ("job_profile_screening_question_id") REFERENCES "job"."job_profile_screening_questions"("job_profile_screening_question_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_profile_screening_question_ideal_answers" DROP CONSTRAINT "FK_688f33910a55bdf1889c605279c"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."UQ_JOB_PROFILE_SCREENING_QUESTION_IDEAL_ANSWERS"`,
    );
    await queryRunner.query(
      `DROP TABLE "job"."job_profile_screening_question_ideal_answers"`,
    );
  }
}
