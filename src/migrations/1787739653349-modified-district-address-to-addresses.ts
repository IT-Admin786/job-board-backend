import { MigrationInterface, QueryRunner } from 'typeorm';

export class ModifiedDistrictAddressToAddresses1787739653349 implements MigrationInterface {
  name = 'ModifiedDistrictAddressToAddresses1787739653349';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "school"."addresses" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "address_line_1" text NOT NULL, "address_line_2" text, "country_id" integer NOT NULL, "state_id" integer NOT NULL, "city_id" integer NOT NULL, "zip_code" character varying(10) NOT NULL, "location" geography(Point,4326), "address_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "districtDistrictId" uuid, CONSTRAINT "PK_7075006c2d82acfeb0ea8c5dce7" PRIMARY KEY ("address_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ADDRESSES_DELETED_AT" ON "school"."addresses"  ("deleted_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" ADD CONSTRAINT "FK_a01c23f48c1bd81a1790e7a6724" FOREIGN KEY ("districtDistrictId") REFERENCES "school"."districts"("district_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" ADD CONSTRAINT "FK_98e1ca336038167c7eb48c02582" FOREIGN KEY ("country_id") REFERENCES "common"."countries"("country_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" ADD CONSTRAINT "FK_7a09eedbe103fab90c2890e525e" FOREIGN KEY ("state_id") REFERENCES "common"."states"("state_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" ADD CONSTRAINT "FK_baebeb388634106e4cbb46192b9" FOREIGN KEY ("city_id") REFERENCES "common"."cities"("city_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" DROP CONSTRAINT "FK_baebeb388634106e4cbb46192b9"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" DROP CONSTRAINT "FK_7a09eedbe103fab90c2890e525e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" DROP CONSTRAINT "FK_98e1ca336038167c7eb48c02582"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" DROP CONSTRAINT "FK_a01c23f48c1bd81a1790e7a6724"`,
    );
    await queryRunner.query(`DROP INDEX "school"."IDX_ADDRESSES_DELETED_AT"`);
    await queryRunner.query(`DROP TABLE "school"."addresses"`);
  }
}
