import { MigrationInterface, QueryRunner } from 'typeorm';

export class Emails1790081858564 implements MigrationInterface {
  name = 'Emails1790081858564';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "auth"."emails_email_type_enum" AS ENUM('personal', 'work', 'unknown')`,
    );
    await queryRunner.query(
      `CREATE TABLE "auth"."emails" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "email_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "contact_id" uuid NOT NULL, "email" character varying(255) NOT NULL, "verified_at" TIMESTAMP, "email_type" "auth"."emails_email_type_enum" NOT NULL DEFAULT 'unknown', CONSTRAINT "PK_f8129e436b5edec6fcddfc46dfa" PRIMARY KEY ("email_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_EMAILS_DELETED_AT" ON "auth"."emails"  ("deleted_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."emails" ADD CONSTRAINT "FK_18e630371ededf594f21a818635" FOREIGN KEY ("contact_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."emails" DROP CONSTRAINT "FK_18e630371ededf594f21a818635"`,
    );
    await queryRunner.query(`DROP INDEX "auth"."IDX_EMAILS_DELETED_AT"`);
    await queryRunner.query(`DROP TABLE "auth"."emails"`);
    await queryRunner.query(`DROP TYPE "auth"."emails_email_type_enum"`);
  }
}
