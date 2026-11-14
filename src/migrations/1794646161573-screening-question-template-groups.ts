import { MigrationInterface, QueryRunner } from 'typeorm';

export class ScreeningQuestionTemplateGroups1794646161573 implements MigrationInterface {
  name = 'ScreeningQuestionTemplateGroups1794646161573';

  public async up(queryRunner: QueryRunner): Promise<void> {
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
      `ALTER TABLE "job"."job_screening_question_template_groups" ADD CONSTRAINT "FK_70500a23f6d536567cf2202475b" FOREIGN KEY ("job_profile_id") REFERENCES "job"."job_profiles"("job_profile_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_template_group_items" ADD CONSTRAINT "FK_4ba26afd79c63c400899a0bb229" FOREIGN KEY ("job_screening_question_template_group_id") REFERENCES "job"."job_screening_question_template_groups"("job_screening_question_template_group_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_template_group_items" ADD CONSTRAINT "FK_7d6eb976c49b1c76b9346eecb18" FOREIGN KEY ("job_screening_question_template_id") REFERENCES "job"."job_screening_question_templates"("job_screening_question_template_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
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
  }
}
