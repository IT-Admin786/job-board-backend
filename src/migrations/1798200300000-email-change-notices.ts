import { MigrationInterface, QueryRunner } from 'typeorm';

export class EmailChangeNotices1798200300000 implements MigrationInterface {
  name = 'EmailChangeNotices1798200300000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "auth"."email_change_notices" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "notice_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "contact_id" uuid NOT NULL, "email" character varying(255) NOT NULL, CONSTRAINT "PK_EMAIL_CHANGE_NOTICES" PRIMARY KEY ("notice_id"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "auth"."email_change_notices"`);
  }
}
