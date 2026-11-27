import { MigrationInterface, QueryRunner } from 'typeorm';

export class ScreeningQuestionTypeOptionsRename1795761418108 implements MigrationInterface {
  name = 'ScreeningQuestionTypeOptionsRename1795761418108';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_profile_screening_questions" DROP CONSTRAINT "FK_JOB_PROFILE_SCREENING_QUESTIONS_JOB_PROFILE"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" DROP CONSTRAINT "FK_d27a8b392580d7bb99af94b10ce"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" RENAME COLUMN "job_screening_question_type_id" TO "screening_question_id"`,
    );
    await queryRunner.query(
      `CREATE TABLE "job"."screening_question_type_options" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "value" character varying(255) NOT NULL, "label" character varying(255) NOT NULL, "screening_question_type_option_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "screening_question_id" uuid NOT NULL, "deactivated_at" TIMESTAMP, CONSTRAINT "PK_cff3099e6ed3546f0633c162774" PRIMARY KEY ("screening_question_type_option_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "UQ_SCREENING_QUESTION_TYPE_OPTIONS" ON "job"."screening_question_type_options"  ("screening_question_id", "value") WHERE deleted_at IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_SCREENING_QUESTION_TYPE_OPTIONS_DELETED_AT" ON "job"."screening_question_type_options"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_SCREENING_QUESTION_TYPE_OPTIONS_DEACTIVATED_AT" ON "job"."screening_question_type_options"  ("deactivated_at") `,
    );
    await queryRunner.query(
      `CREATE TYPE "job"."screening_questions_input_type_enum" AS ENUM('boolean', 'date', 'numeric', 'radio', 'checkbox')`,
    );
    await queryRunner.query(
      `CREATE TABLE "job"."screening_questions" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "screening_question_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "label" character varying(100) NOT NULL, "questions" character varying(255) NOT NULL, "input_type" "job"."screening_questions_input_type_enum" NOT NULL, "deactivated_at" TIMESTAMP, CONSTRAINT "PK_d7eff68d231ea0c8758841d575c" PRIMARY KEY ("screening_question_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_SCREENING_QUESTIONS_DELETED_AT" ON "job"."screening_questions"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_SCREENING_QUESTIONS_DEACTIVATED_AT" ON "job"."screening_questions"  ("deactivated_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "job"."screening_question_categories" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "screening_question_category_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(100) NOT NULL, "deactivated_at" TIMESTAMP, CONSTRAINT "PK_1f85e36536b88aee66c50910a5d" PRIMARY KEY ("screening_question_category_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_SCREENING_QUESTION_CATEGORIES_DELETED_AT" ON "job"."screening_question_categories"  ("deleted_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_profile_screening_questions" ADD CONSTRAINT "FK_45ee3718a7eaab5a54555bb3d75" FOREIGN KEY ("job_profile_id") REFERENCES "job"."job_profiles"("job_profile_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."screening_question_type_options" ADD CONSTRAINT "FK_3963788a0fdf94ad96e7bf50ed5" FOREIGN KEY ("screening_question_id") REFERENCES "job"."screening_questions"("screening_question_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" ADD CONSTRAINT "FK_9cd5084e77cdad98fefa1861f2a" FOREIGN KEY ("screening_question_id") REFERENCES "job"."screening_questions"("screening_question_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" DROP CONSTRAINT "FK_9cd5084e77cdad98fefa1861f2a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."screening_question_type_options" DROP CONSTRAINT "FK_3963788a0fdf94ad96e7bf50ed5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_profile_screening_questions" DROP CONSTRAINT "FK_45ee3718a7eaab5a54555bb3d75"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."IDX_SCREENING_QUESTION_CATEGORIES_DELETED_AT"`,
    );
    await queryRunner.query(`DROP TABLE "job"."screening_question_categories"`);
    await queryRunner.query(
      `DROP INDEX "job"."IDX_SCREENING_QUESTIONS_DEACTIVATED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."IDX_SCREENING_QUESTIONS_DELETED_AT"`,
    );
    await queryRunner.query(`DROP TABLE "job"."screening_questions"`);
    await queryRunner.query(
      `DROP TYPE "job"."screening_questions_input_type_enum"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."IDX_SCREENING_QUESTION_TYPE_OPTIONS_DEACTIVATED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."IDX_SCREENING_QUESTION_TYPE_OPTIONS_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."UQ_SCREENING_QUESTION_TYPE_OPTIONS"`,
    );
    await queryRunner.query(
      `DROP TABLE "job"."screening_question_type_options"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" RENAME COLUMN "screening_question_id" TO "job_screening_question_type_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" ADD CONSTRAINT "FK_d27a8b392580d7bb99af94b10ce" FOREIGN KEY ("job_screening_question_type_id") REFERENCES "job"."job_screening_question_types"("job_screening_question_type_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_profile_screening_questions" ADD CONSTRAINT "FK_JOB_PROFILE_SCREENING_QUESTIONS_JOB_PROFILE" FOREIGN KEY ("job_profile_id") REFERENCES "job"."job_profiles"("job_profile_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }
}
