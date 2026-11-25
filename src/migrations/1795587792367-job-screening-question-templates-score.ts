import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobScreeningQuestionTemplatesScore1795587792367 implements MigrationInterface {
  name = 'JobScreeningQuestionTemplatesScore1795587792367';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "auth"."contact_documents_type_enum" AS ENUM('RESUME', 'COVER_LETTER', 'CERTIFICATE', 'OTHER')`,
    );
    await queryRunner.query(
      `CREATE TYPE "auth"."contact_documents_media_type_enum" AS ENUM('image', 'video', 'document', 'text')`,
    );
    await queryRunner.query(
      `CREATE TABLE "auth"."contact_documents" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "contact_document_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "contact_id" uuid NOT NULL, "type" "auth"."contact_documents_type_enum" NOT NULL, "file_name" character varying(255) NOT NULL, "file_url" text NOT NULL, "media_type" "auth"."contact_documents_media_type_enum" NOT NULL, "mime_type" character varying(255) NOT NULL, "file_size" integer NOT NULL, "is_primary" boolean NOT NULL DEFAULT false, CONSTRAINT "PK_67306ed9cc87d7367a094edebe8" PRIMARY KEY ("contact_document_id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_CONTACT_DOCUMENTS_PRIMARY_RESUME" ON "auth"."contact_documents"  ("contact_id") WHERE "type" = 'RESUME' AND "is_primary" = true AND "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_CONTACT_DOCUMENTS_DELETED_AT" ON "auth"."contact_documents"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_CONTACT_DOCUMENTS_CONTACT_ID_TYPE" ON "auth"."contact_documents"  ("contact_id", "type") `,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_templates" ADD "score" integer NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_documents" ADD CONSTRAINT "FK_ad3d8b43401c42c967e963d6fd7" FOREIGN KEY ("contact_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_documents" DROP CONSTRAINT "FK_ad3d8b43401c42c967e963d6fd7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_templates" DROP COLUMN "score"`,
    );
    await queryRunner.query(
      `DROP INDEX "auth"."IDX_CONTACT_DOCUMENTS_CONTACT_ID_TYPE"`,
    );
    await queryRunner.query(
      `DROP INDEX "auth"."IDX_CONTACT_DOCUMENTS_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "auth"."UQ_CONTACT_DOCUMENTS_PRIMARY_RESUME"`,
    );
    await queryRunner.query(`DROP TABLE "auth"."contact_documents"`);
    await queryRunner.query(
      `DROP TYPE "auth"."contact_documents_media_type_enum"`,
    );
    await queryRunner.query(`DROP TYPE "auth"."contact_documents_type_enum"`);
  }
}
