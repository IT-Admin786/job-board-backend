import { MigrationInterface, QueryRunner } from 'typeorm';

export class ScreeningQuestionsAndCategories1795677781581 implements MigrationInterface {
  name = 'ScreeningQuestionsAndCategories1795677781581';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_type_options" DROP CONSTRAINT "FK_0f2d814bfd5e1f9e623bafac4e1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" DROP CONSTRAINT "FK_d27a8b392580d7bb99af94b10ce"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_templates" DROP CONSTRAINT "FK_ed62ee9c648561020b5e5feb7ba"`,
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
      `ALTER TABLE "job"."job_screening_question_type_options" ADD CONSTRAINT "FK_0f2d814bfd5e1f9e623bafac4e1" FOREIGN KEY ("job_screening_question_type_id") REFERENCES "job"."screening_questions"("screening_question_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" ADD CONSTRAINT "FK_d27a8b392580d7bb99af94b10ce" FOREIGN KEY ("job_screening_question_type_id") REFERENCES "job"."screening_questions"("screening_question_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_templates" ADD CONSTRAINT "FK_ed62ee9c648561020b5e5feb7ba" FOREIGN KEY ("job_screening_question_type_id") REFERENCES "job"."screening_questions"("screening_question_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_templates" DROP CONSTRAINT "FK_ed62ee9c648561020b5e5feb7ba"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" DROP CONSTRAINT "FK_d27a8b392580d7bb99af94b10ce"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_type_options" DROP CONSTRAINT "FK_0f2d814bfd5e1f9e623bafac4e1"`,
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
      `ALTER TABLE "job"."job_screening_question_templates" ADD CONSTRAINT "FK_ed62ee9c648561020b5e5feb7ba" FOREIGN KEY ("job_screening_question_type_id") REFERENCES "job"."job_screening_question_types"("job_screening_question_type_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" ADD CONSTRAINT "FK_d27a8b392580d7bb99af94b10ce" FOREIGN KEY ("job_screening_question_type_id") REFERENCES "job"."job_screening_question_types"("job_screening_question_type_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_type_options" ADD CONSTRAINT "FK_0f2d814bfd5e1f9e623bafac4e1" FOREIGN KEY ("job_screening_question_type_id") REFERENCES "job"."job_screening_question_types"("job_screening_question_type_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }
}
