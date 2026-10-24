import { MigrationInterface, QueryRunner } from 'typeorm';

export class ScreeningQuestions1792824536146 implements MigrationInterface {
  name = 'ScreeningQuestions1792824536146';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "blog"."blogs" DROP CONSTRAINT "FK_BLOGS_JOB_CATEGORY_ID"`,
    );
    await queryRunner.query(
      `CREATE TABLE "job"."job_screening_ideal_answers" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "job_screening_ideal_answer_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "job_screening_question_id" uuid NOT NULL, "ideal_answer" character varying(255) NOT NULL, CONSTRAINT "PK_dbf06776ecd9af7a098c65aa86f" PRIMARY KEY ("job_screening_ideal_answer_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_SCREENING_IDEAL_ANSWERS_DELETED_AT" ON "job"."job_screening_ideal_answers"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "job"."job_screening_question_types" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "job_screening_question_type_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(100) NOT NULL, "question_template" character varying(255) NOT NULL, "input_type" character varying(255) NOT NULL, CONSTRAINT "PK_9d9e084089f10f5098263d0fbfb" PRIMARY KEY ("job_screening_question_type_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_SCREENING_QUESTION_TYPES_DELETED_AT" ON "job"."job_screening_question_types"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "job"."job_screening_question_type_options" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "job_screening_question_type_option_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "job_screening_question_type_id" uuid NOT NULL, "job_screening_question_option_id" uuid NOT NULL, CONSTRAINT "PK_5318d1b03e7d40823c46b60b8b7" PRIMARY KEY ("job_screening_question_type_option_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_SCREENING_QUESTION_TYPE_OPTIONS_DELETED_AT" ON "job"."job_screening_question_type_options"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "job"."job_screening_question_options" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "job_screening_question_option_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "value" character varying(255) NOT NULL, "label" character varying(255) NOT NULL, CONSTRAINT "PK_053a61f5dcc438d89f332577d67" PRIMARY KEY ("job_screening_question_option_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_SCREENING_QUESTION_OPTIONS_DELETED_AT" ON "job"."job_screening_question_options"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "job"."job_screening_question_custom_options" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "job_screening_question_custom_option_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "job_screening_question_id" uuid NOT NULL, "job_screening_question_option_id" uuid NOT NULL, CONSTRAINT "PK_20a8ff22701c2039dd3f9afb03f" PRIMARY KEY ("job_screening_question_custom_option_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_SCREENING_QUESTION_CUSTOM_OPTIONS_DELETED_AT" ON "job"."job_screening_question_custom_options"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "job"."job_screening_questions" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "job_screening_question_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "job_id" uuid NOT NULL, "job_screening_question_type_id" uuid, "custom_question" character varying(255), "custom_question_input_type" character varying(255), "deal_breaker" boolean NOT NULL DEFAULT false, "is_required" boolean NOT NULL DEFAULT false, CONSTRAINT "PK_0d2e0f44f30f73b4f5c3ace95a8" PRIMARY KEY ("job_screening_question_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_SCREENING_QUESTIONS_DELETED_AT" ON "job"."job_screening_questions"  ("deleted_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_ideal_answers" ADD CONSTRAINT "FK_41aa07bae1ecf5eaeb1bad40c1f" FOREIGN KEY ("job_screening_question_id") REFERENCES "job"."job_screening_questions"("job_screening_question_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_type_options" ADD CONSTRAINT "FK_0f2d814bfd5e1f9e623bafac4e1" FOREIGN KEY ("job_screening_question_type_id") REFERENCES "job"."job_screening_question_types"("job_screening_question_type_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_type_options" ADD CONSTRAINT "FK_06dc9a2c2c29ccf4b546a5b3864" FOREIGN KEY ("job_screening_question_option_id") REFERENCES "job"."job_screening_question_options"("job_screening_question_option_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_custom_options" ADD CONSTRAINT "FK_e675df48a0babada865b2403c69" FOREIGN KEY ("job_screening_question_id") REFERENCES "job"."job_screening_questions"("job_screening_question_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_custom_options" ADD CONSTRAINT "FK_921b693a712e55ecd459fe0df48" FOREIGN KEY ("job_screening_question_option_id") REFERENCES "job"."job_screening_question_options"("job_screening_question_option_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" ADD CONSTRAINT "FK_b33684043cd22e4e38ca158f8dd" FOREIGN KEY ("job_id") REFERENCES "job"."jobs"("job_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" ADD CONSTRAINT "FK_d27a8b392580d7bb99af94b10ce" FOREIGN KEY ("job_screening_question_type_id") REFERENCES "job"."job_screening_question_types"("job_screening_question_type_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD CONSTRAINT "FK_81435fbda5f6ad8418761f14e33" FOREIGN KEY ("school_id") REFERENCES "school"."schools"("school_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."blogs" ADD CONSTRAINT "FK_f99eed451e2fddbdc6db805159c" FOREIGN KEY ("job_category_id") REFERENCES "job"."job-categories"("job_category_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "blog"."blogs" DROP CONSTRAINT "FK_f99eed451e2fddbdc6db805159c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP CONSTRAINT "FK_81435fbda5f6ad8418761f14e33"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" DROP CONSTRAINT "FK_d27a8b392580d7bb99af94b10ce"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" DROP CONSTRAINT "FK_b33684043cd22e4e38ca158f8dd"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_custom_options" DROP CONSTRAINT "FK_921b693a712e55ecd459fe0df48"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_custom_options" DROP CONSTRAINT "FK_e675df48a0babada865b2403c69"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_type_options" DROP CONSTRAINT "FK_06dc9a2c2c29ccf4b546a5b3864"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_type_options" DROP CONSTRAINT "FK_0f2d814bfd5e1f9e623bafac4e1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_ideal_answers" DROP CONSTRAINT "FK_41aa07bae1ecf5eaeb1bad40c1f"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_SCREENING_QUESTIONS_DELETED_AT"`,
    );
    await queryRunner.query(`DROP TABLE "job"."job_screening_questions"`);
    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_SCREENING_QUESTION_CUSTOM_OPTIONS_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP TABLE "job"."job_screening_question_custom_options"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_SCREENING_QUESTION_OPTIONS_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP TABLE "job"."job_screening_question_options"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_SCREENING_QUESTION_TYPE_OPTIONS_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP TABLE "job"."job_screening_question_type_options"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_SCREENING_QUESTION_TYPES_DELETED_AT"`,
    );
    await queryRunner.query(`DROP TABLE "job"."job_screening_question_types"`);
    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_SCREENING_IDEAL_ANSWERS_DELETED_AT"`,
    );
    await queryRunner.query(`DROP TABLE "job"."job_screening_ideal_answers"`);
    await queryRunner.query(
      `ALTER TABLE "blog"."blogs" ADD CONSTRAINT "FK_BLOGS_JOB_CATEGORY_ID" FOREIGN KEY ("job_category_id") REFERENCES "job"."job-categories"("job_category_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }
}
