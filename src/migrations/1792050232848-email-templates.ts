import { MigrationInterface, QueryRunner } from 'typeorm';

export class EmailTemplates1792050232848 implements MigrationInterface {
  name = 'EmailTemplates1792050232848';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "common"."email_templates" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "email_template_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(100) NOT NULL, "description" character varying(255), "subject" character varying(255) NOT NULL, "html" text, "text" text, "deactivated_at" TIMESTAMP, CONSTRAINT "CHK_EMAIL_TEMPLATES_BODY" CHECK ("html" IS NOT NULL OR "text" IS NOT NULL), CONSTRAINT "PK_de49a45f63cce54faa82e624c30" PRIMARY KEY ("email_template_id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_EMAIL_TEMPLATES_UNIQUE_NAME" ON "common"."email_templates"  ("name") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_EMAIL_TEMPLATES_DELETED_AT" ON "common"."email_templates"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE TYPE "common"."email_template_variables_type_enum" AS ENUM('text', 'url', 'number', 'date')`,
    );
    await queryRunner.query(
      `CREATE TABLE "common"."email_template_variables" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "email_template_variable_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "email_template_id" uuid NOT NULL, "name" character varying(100) NOT NULL, "type" "common"."email_template_variables_type_enum" NOT NULL DEFAULT 'text', "is_required" boolean NOT NULL DEFAULT true, CONSTRAINT "PK_1209853d1ec98cc029053eda3cb" PRIMARY KEY ("email_template_variable_id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_EMAIL_TEMPLATE_VARIABLES_TEMPLATE_NAME" ON "common"."email_template_variables"  ("email_template_id", "name") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_EMAIL_TEMPLATE_VARIABLES_EMAIL_TEMPLATE_ID" ON "common"."email_template_variables"  ("email_template_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_EMAIL_TEMPLATE_VARIABLES_DELETED_AT" ON "common"."email_template_variables"  ("deleted_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."email_template_variables" ADD CONSTRAINT "FK_9b08ceec70b8c13657a56aeff60" FOREIGN KEY ("email_template_id") REFERENCES "common"."email_templates"("email_template_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "common"."email_template_variables" DROP CONSTRAINT "FK_9b08ceec70b8c13657a56aeff60"`,
    );
    await queryRunner.query(
      `DROP INDEX "common"."IDX_EMAIL_TEMPLATE_VARIABLES_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "common"."IDX_EMAIL_TEMPLATE_VARIABLES_EMAIL_TEMPLATE_ID"`,
    );
    await queryRunner.query(
      `DROP INDEX "common"."UQ_EMAIL_TEMPLATE_VARIABLES_TEMPLATE_NAME"`,
    );
    await queryRunner.query(`DROP TABLE "common"."email_template_variables"`);
    await queryRunner.query(
      `DROP TYPE "common"."email_template_variables_type_enum"`,
    );
    await queryRunner.query(
      `DROP INDEX "common"."IDX_EMAIL_TEMPLATES_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "common"."UQ_EMAIL_TEMPLATES_UNIQUE_NAME"`,
    );
    await queryRunner.query(`DROP TABLE "common"."email_templates"`);
  }
}
