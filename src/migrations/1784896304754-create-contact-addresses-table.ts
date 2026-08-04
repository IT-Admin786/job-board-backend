import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateContactAddressesTable1784896304754 implements MigrationInterface {
  name = 'CreateContactAddressesTable1784896304754';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "auth"."contact_addresses" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "label" character varying(255) NOT NULL, "address_line_1" text NOT NULL, "address_line_2" text, "country_id" integer NOT NULL, "state_id" integer NOT NULL, "city_id" integer NOT NULL, "zip_code" character varying(10) NOT NULL, "location" geography(Point,4326), "contact_address_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "contact_id" uuid NOT NULL, "contact_person" character varying(100), "contact_phone" character varying(20), CONSTRAINT "PK_2b39315ebce3c793ab03dc34b08" PRIMARY KEY ("contact_address_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_CONTACT_ADDRESSES_DELETED_AT" ON "auth"."contact_addresses"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_95996fe15cc35ebbe9edfe5aac" ON "auth"."contact_addresses"  ("contact_id", "label") `,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" ADD CONSTRAINT "FK_0bd8c1f3042aeec27522dffb833" FOREIGN KEY ("contact_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" ADD CONSTRAINT "FK_36485b7f941b6d47788ed606264" FOREIGN KEY ("country_id") REFERENCES "common"."countries"("country_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" ADD CONSTRAINT "FK_7df13201a59f67137a6c78e3187" FOREIGN KEY ("state_id") REFERENCES "common"."states"("state_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" ADD CONSTRAINT "FK_e705a7da08f1dbcee9f1488630d" FOREIGN KEY ("city_id") REFERENCES "common"."cities"("city_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" DROP CONSTRAINT "FK_e705a7da08f1dbcee9f1488630d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" DROP CONSTRAINT "FK_7df13201a59f67137a6c78e3187"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" DROP CONSTRAINT "FK_36485b7f941b6d47788ed606264"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" DROP CONSTRAINT "FK_0bd8c1f3042aeec27522dffb833"`,
    );
    await queryRunner.query(
      `DROP INDEX "auth"."IDX_95996fe15cc35ebbe9edfe5aac"`,
    );
    await queryRunner.query(
      `DROP INDEX "auth"."IDX_CONTACT_ADDRESSES_DELETED_AT"`,
    );
    await queryRunner.query(`DROP TABLE "auth"."contact_addresses"`);
  }
}
