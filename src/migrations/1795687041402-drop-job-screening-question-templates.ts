import { MigrationInterface, QueryRunner } from 'typeorm';

export class DropJobScreeningQuestionTemplates1795687041402 implements MigrationInterface {
  name = 'DropJobScreeningQuestionTemplates1795687041402';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Child tables first: all of them reference job_screening_question_templates.
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_template_group_items" DROP CONSTRAINT "FK_7d6eb976c49b1c76b9346eecb18"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_template_group_items" DROP CONSTRAINT "FK_4ba26afd79c63c400899a0bb229"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_template_groups" DROP CONSTRAINT "FK_70500a23f6d536567cf2202475b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_template_ideal_answers" DROP CONSTRAINT "FK_6880e415363ccad939020944d1b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_option_templates" DROP CONSTRAINT "FK_95376d7c70dd4cce8f084f73fc4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_templates" DROP CONSTRAINT "FK_ed62ee9c648561020b5e5feb7ba"`,
    );

    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_SCREENING_QUESTION_TEMPLATE_GROUP_ITEMS_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."UQ_JOB_SCREENING_QUESTION_TEMPLATE_GROUP_ITEMS"`,
    );
    await queryRunner.query(
      `DROP TABLE "job"."job_screening_question_template_group_items"`,
    );

    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_SCREENING_QUESTION_TEMPLATE_GROUPS_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."UQ_JOB_SCREENING_QUESTION_TEMPLATE_GROUPS"`,
    );
    await queryRunner.query(
      `DROP TABLE "job"."job_screening_question_template_groups"`,
    );

    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_SCREENING_TEMPLATE_IDEAL_ANSWERS_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."UQ_JOB_SCREENING_TEMPLATE_IDEAL_ANSWERS"`,
    );
    await queryRunner.query(
      `DROP TABLE "job"."job_screening_template_ideal_answers"`,
    );

    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_SCREENING_QUESTION_OPTION_TEMPLATES_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "job"."UQ_JOB_SCREENING_QUESTION_OPTION_TEMPLATES"`,
    );
    await queryRunner.query(
      `DROP TABLE "job"."job_screening_question_option_templates"`,
    );

    await queryRunner.query(
      `DROP INDEX "job"."IDX_JOB_SCREENING_QUESTION_TEMPLATES_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP TABLE "job"."job_screening_question_templates"`,
    );
    await queryRunner.query(
      `DROP TYPE "job"."job_screening_question_templates_question_input_type_enum"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Recreates the tables in the shape they had before this migration
    // (templates without job_profile_id, with score). Data is not restored.
    await queryRunner.query(
      `CREATE TYPE "job"."job_screening_question_templates_question_input_type_enum" AS ENUM('boolean', 'date', 'numeric', 'radio', 'checkbox')`,
    );
    await queryRunner.query(
      `CREATE TABLE "job"."job_screening_question_templates" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "question" character varying(255) NOT NULL, "question_input_type" "job"."job_screening_question_templates_question_input_type_enum" NOT NULL, "deal_breaker" boolean NOT NULL DEFAULT false, "is_required" boolean NOT NULL DEFAULT false, "job_screening_question_template_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "job_screening_question_type_id" uuid, "score" integer NOT NULL DEFAULT '0', CONSTRAINT "PK_7cb5716cc093a4f9e330a92e384" PRIMARY KEY ("job_screening_question_template_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_SCREENING_QUESTION_TEMPLATES_DELETED_AT" ON "job"."job_screening_question_templates" ("deleted_at") `,
    );

    await queryRunner.query(
      `CREATE TABLE "job"."job_screening_question_option_templates" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "value" character varying(255) NOT NULL, "label" character varying(255) NOT NULL, "job_screening_question_option_template_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "job_screening_question_template_id" uuid NOT NULL, CONSTRAINT "PK_ebe648de515047b13d1ca2fdb6d" PRIMARY KEY ("job_screening_question_option_template_id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_JOB_SCREENING_QUESTION_OPTION_TEMPLATES" ON "job"."job_screening_question_option_templates" ("job_screening_question_template_id", "value") WHERE deleted_at IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_SCREENING_QUESTION_OPTION_TEMPLATES_DELETED_AT" ON "job"."job_screening_question_option_templates" ("deleted_at") `,
    );

    await queryRunner.query(
      `CREATE TABLE "job"."job_screening_template_ideal_answers" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "ideal_answer" character varying(255) NOT NULL, "job_screening_template_ideal_answer_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "job_screening_question_template_id" uuid NOT NULL, CONSTRAINT "PK_77127ed317fe2b93b94b3fb311b" PRIMARY KEY ("job_screening_template_ideal_answer_id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_JOB_SCREENING_TEMPLATE_IDEAL_ANSWERS" ON "job"."job_screening_template_ideal_answers" ("job_screening_question_template_id", "ideal_answer") WHERE deleted_at IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_SCREENING_TEMPLATE_IDEAL_ANSWERS_DELETED_AT" ON "job"."job_screening_template_ideal_answers" ("deleted_at") `,
    );

    await queryRunner.query(
      `CREATE TABLE "job"."job_screening_question_template_groups" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "job_screening_question_template_group_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "job_profile_id" uuid NOT NULL, "name" character varying(100) NOT NULL, "description" text, CONSTRAINT "PK_83cd03551e3334516f17fcd54bc" PRIMARY KEY ("job_screening_question_template_group_id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_JOB_SCREENING_QUESTION_TEMPLATE_GROUPS" ON "job"."job_screening_question_template_groups" ("job_profile_id", "name") WHERE deleted_at IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_SCREENING_QUESTION_TEMPLATE_GROUPS_DELETED_AT" ON "job"."job_screening_question_template_groups" ("deleted_at") `,
    );

    await queryRunner.query(
      `CREATE TABLE "job"."job_screening_question_template_group_items" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "job_screening_question_template_group_item_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "job_screening_question_template_group_id" uuid NOT NULL, "job_screening_question_template_id" uuid NOT NULL, CONSTRAINT "PK_ebf75fbe29911ebd5f01f76b945" PRIMARY KEY ("job_screening_question_template_group_item_id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_JOB_SCREENING_QUESTION_TEMPLATE_GROUP_ITEMS" ON "job"."job_screening_question_template_group_items" ("job_screening_question_template_group_id", "job_screening_question_template_id") WHERE deleted_at IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_JOB_SCREENING_QUESTION_TEMPLATE_GROUP_ITEMS_DELETED_AT" ON "job"."job_screening_question_template_group_items" ("deleted_at") `,
    );

    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_templates" ADD CONSTRAINT "FK_ed62ee9c648561020b5e5feb7ba" FOREIGN KEY ("job_screening_question_type_id") REFERENCES "job"."job_screening_question_types"("job_screening_question_type_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_option_templates" ADD CONSTRAINT "FK_95376d7c70dd4cce8f084f73fc4" FOREIGN KEY ("job_screening_question_template_id") REFERENCES "job"."job_screening_question_templates"("job_screening_question_template_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_template_ideal_answers" ADD CONSTRAINT "FK_6880e415363ccad939020944d1b" FOREIGN KEY ("job_screening_question_template_id") REFERENCES "job"."job_screening_question_templates"("job_screening_question_template_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_template_groups" ADD CONSTRAINT "FK_70500a23f6d536567cf2202475b" FOREIGN KEY ("job_profile_id") REFERENCES "job"."job_profiles"("job_profile_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_template_group_items" ADD CONSTRAINT "FK_4ba26afd79c63c400899a0bb229" FOREIGN KEY ("job_screening_question_template_group_id") REFERENCES "job"."job_screening_question_template_groups"("job_screening_question_template_group_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_template_group_items" ADD CONSTRAINT "FK_7d6eb976c49b1c76b9346eecb18" FOREIGN KEY ("job_screening_question_template_id") REFERENCES "job"."job_screening_question_templates"("job_screening_question_template_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }
}
