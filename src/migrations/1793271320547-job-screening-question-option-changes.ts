import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobScreeningQuestionOptionChanges1793271320547 implements MigrationInterface {
  name = 'JobScreeningQuestionOptionChanges1793271320547';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_type_options" DROP CONSTRAINT "FK_06dc9a2c2c29ccf4b546a5b3864"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_SCREENING_QUESTION_OPTIONS_DEACTIVATED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."UQ_JOB_SCREENING_QUESTION_TYPE_OPTIONS"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_options" RENAME COLUMN "deactivated_at" TO "job_screening_question_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_type_options" DROP COLUMN "job_screening_question_option_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" DROP COLUMN "question"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" DROP COLUMN "question_input_type"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_type_options" ADD "value" character varying(255) NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_type_options" ADD "label" character varying(255) NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" ADD "custom_question" character varying(255)`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" ADD "custom_question_input_type" character varying(255)`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_options" DROP COLUMN "job_screening_question_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_options" ADD "job_screening_question_id" uuid NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "UQ_JOB_SCREENING_QUESTION_OPTIONS" ON "job"."job_screening_question_options"  ("job_screening_question_id", "value") WHERE deleted_at IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "UQ_JOB_SCREENING_QUESTION_TYPE_OPTIONS" ON "job"."job_screening_question_type_options"  ("job_screening_question_type_id", "value") WHERE deleted_at IS NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_options" ADD CONSTRAINT "FK_9726b6c774e50d66a57854af94e" FOREIGN KEY ("job_screening_question_id") REFERENCES "job"."job_screening_questions"("job_screening_question_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_options" DROP CONSTRAINT "FK_9726b6c774e50d66a57854af94e"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."UQ_JOB_SCREENING_QUESTION_TYPE_OPTIONS"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."UQ_JOB_SCREENING_QUESTION_OPTIONS"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_options" DROP COLUMN "job_screening_question_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_options" ADD "job_screening_question_id" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" DROP COLUMN "custom_question_input_type"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" DROP COLUMN "custom_question"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_type_options" DROP COLUMN "label"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_type_options" DROP COLUMN "value"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" ADD "question_input_type" character varying(255)`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" ADD "question" character varying(255)`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_type_options" ADD "job_screening_question_option_id" uuid NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_options" RENAME COLUMN "job_screening_question_id" TO "deactivated_at"`,
    );
    await queryRunner.query(
      `CREATE INDEX "UQ_JOB_SCREENING_QUESTION_TYPE_OPTIONS" ON "job"."job_screening_question_type_options" USING btree ("job_screening_question_option_id", "job_screening_question_type_id") WHERE (deleted_at IS NULL)`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_SCREENING_QUESTION_OPTIONS_DEACTIVATED_AT" ON "job"."job_screening_question_options" USING btree ("deactivated_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_type_options" ADD CONSTRAINT "FK_06dc9a2c2c29ccf4b546a5b3864" FOREIGN KEY ("job_screening_question_option_id") REFERENCES "job"."job_screening_question_options"("job_screening_question_option_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }
}
