import { MigrationInterface, QueryRunner } from 'typeorm';

export class ScreeningQuestionOptionsRename1795773122156 implements MigrationInterface {
  name = 'ScreeningQuestionOptionsRename1795773122156';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "job"."screening_question_options" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "value" character varying(255) NOT NULL, "label" character varying(255) NOT NULL, "screening_question_option_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "screening_question_id" uuid NOT NULL, CONSTRAINT "PK_f757ea0829e25d14e9e766fa2ea" PRIMARY KEY ("screening_question_option_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "UQ_SCREENING_QUESTION_OPTIONS" ON "job"."screening_question_options"  ("screening_question_id", "value") WHERE deleted_at IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_SCREENING_QUESTION_OPTIONS_DELETED_AT" ON "job"."screening_question_options"  ("deleted_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."screening_question_options" ADD CONSTRAINT "FK_8635623170c787bed3b3912d821" FOREIGN KEY ("screening_question_id") REFERENCES "job"."screening_questions"("screening_question_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."screening_question_options" DROP CONSTRAINT "FK_8635623170c787bed3b3912d821"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."IDX_SCREENING_QUESTION_OPTIONS_DELETED_AT"`,
    );
    await queryRunner.query(`DROP INDEX "job"."UQ_SCREENING_QUESTION_OPTIONS"`);
    await queryRunner.query(`DROP TABLE "job"."screening_question_options"`);
  }
}
