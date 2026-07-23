import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateContactReferenceTable1784809694205 implements MigrationInterface {
  name = 'CreateContactReferenceTable1784809694205';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "auth"."contact_references" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "label" character varying(255) NOT NULL, "address_line_1" text NOT NULL, "address_line_2" text, "country_id" integer NOT NULL, "state_id" integer NOT NULL, "city_id" integer NOT NULL, "zip_code" character varying(10) NOT NULL, "location" geography(Point,4326), "firstname" character varying(100) NOT NULL, "lastname" character varying(100) NOT NULL, "title" character varying(100) NOT NULL, "relationship" character varying(255) NOT NULL, "email" character varying(255) NOT NULL, "mobile" character varying(20) NOT NULL, "from_date" date NOT NULL, "to_date" date NOT NULL, "reference_letter" character varying, "contact_reference_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "contact_id" uuid NOT NULL, CONSTRAINT "PK_aa44669db79f7746149f52021af" PRIMARY KEY ("contact_reference_id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_c00a1ac5f16beb097d75adce9e" ON "auth"."contact_references"  ("contact_id", "mobile") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_be332e51d2102ff65d11d7409b" ON "auth"."contact_references"  ("contact_id", "email") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_CONTACT_REFERENCE_DELETED_AT" ON "auth"."contact_references"  ("deleted_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" ADD CONSTRAINT "FK_159c789ce0a9be494e4ae1ce808" FOREIGN KEY ("contact_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" DROP CONSTRAINT "FK_159c789ce0a9be494e4ae1ce808"`,
    );
    await queryRunner.query(
      `DROP INDEX "auth"."IDX_CONTACT_REFERENCE_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "auth"."IDX_be332e51d2102ff65d11d7409b"`,
    );
    await queryRunner.query(
      `DROP INDEX "auth"."IDX_c00a1ac5f16beb097d75adce9e"`,
    );
    await queryRunner.query(`DROP TABLE "auth"."contact_references"`);
  }
}
