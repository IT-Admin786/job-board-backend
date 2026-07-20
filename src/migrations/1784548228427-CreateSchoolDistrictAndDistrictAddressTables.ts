import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSchoolDistrictAndDistrictAddressTables1784548228427 implements MigrationInterface {
  name = 'CreateSchoolDistrictAndDistrictAddressTables1784548228427';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "common"."countries" ("country_id" SERIAL NOT NULL, "name" character varying(100) NOT NULL, "iso2_code" character varying(2), "iso3_code" character varying(3), "phone_code" character varying(20) NOT NULL, "currency_code" character varying(3) NOT NULL, "timezone" character varying(100), "deactivated_at" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), CONSTRAINT "UQ_a43211da7bd4915eefc66aad21d" UNIQUE ("iso2_code"), CONSTRAINT "UQ_1266c691dbbda998db83d8213c2" UNIQUE ("iso3_code"), CONSTRAINT "UQ_af6d450c5753c16432433e64035" UNIQUE ("phone_code"), CONSTRAINT "UQ_990cdb8283f04fff6495d013524" UNIQUE ("currency_code"), CONSTRAINT "PK_9886b09af4b4724d595b2e3923c" PRIMARY KEY ("country_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "common"."states" ("state_id" SERIAL NOT NULL, "name" character varying(100) NOT NULL, "code" character varying(10), "country_id" integer NOT NULL, "deactivated_at" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), CONSTRAINT "PK_ff33a640e169fce04a8a13d8c6a" PRIMARY KEY ("state_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "common"."cities" ("city_id" SERIAL NOT NULL, "name" character varying(100) NOT NULL, "state_id" integer NOT NULL, "code" character varying(10), "deactivated_at" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), CONSTRAINT "PK_2cea114a4d9e4edb1a69d4eb079" PRIMARY KEY ("city_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "school"."schools" ("school_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "district_id" uuid NOT NULL, "name" character varying(255) NOT NULL, "description" text, "slug" character varying(255) NOT NULL, "website" text, "logo_url" text, "marketing_subscribed_at" TIMESTAMP, "contact_mobile_country_code" character varying(10), "contact_mobile" character varying(20), CONSTRAINT "PK_b583c16d9acb0fac63d8315db39" PRIMARY KEY ("school_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "school"."districts" ("district_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(255) NOT NULL, CONSTRAINT "UQ_6a6fd6d258022e5576afbad90b4" UNIQUE ("name"), CONSTRAINT "PK_99d9f2ae5540b699f2f56446549" PRIMARY KEY ("district_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "school"."district_addresses" ("district_address_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "district_id" uuid NOT NULL, "label" character varying(255) NOT NULL, "address_line_1" text NOT NULL, "address_line_2" text, "country_id" integer NOT NULL, "state_id" integer NOT NULL, "city_id" integer NOT NULL, "zip_code" character varying(10) NOT NULL, "location" geography(Point,4326), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "updated_at" TIMESTAMP DEFAULT now(), CONSTRAINT "PK_8a83ad885bcf4bb22b4ae005117" PRIMARY KEY ("district_address_id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."states" ADD CONSTRAINT "FK_f3bbd0bc19bb6d8a887add08461" FOREIGN KEY ("country_id") REFERENCES "common"."countries"("country_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."cities" ADD CONSTRAINT "FK_1229b56aa12cae674b824fccd13" FOREIGN KEY ("state_id") REFERENCES "common"."states"("state_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" ADD CONSTRAINT "FK_e132cf1a5ee0510c7bd221eb83c" FOREIGN KEY ("district_id") REFERENCES "school"."districts"("district_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."district_addresses" ADD CONSTRAINT "FK_f55ba4e8858ab1a103b0ffb7d47" FOREIGN KEY ("district_id") REFERENCES "school"."districts"("district_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "school"."district_addresses" DROP CONSTRAINT "FK_f55ba4e8858ab1a103b0ffb7d47"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" DROP CONSTRAINT "FK_e132cf1a5ee0510c7bd221eb83c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."cities" DROP CONSTRAINT "FK_1229b56aa12cae674b824fccd13"`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."states" DROP CONSTRAINT "FK_f3bbd0bc19bb6d8a887add08461"`,
    );
    await queryRunner.query(`DROP TABLE "school"."district_addresses"`);
    await queryRunner.query(`DROP TABLE "school"."districts"`);
    await queryRunner.query(`DROP TABLE "school"."schools"`);
    await queryRunner.query(`DROP TABLE "common"."cities"`);
    await queryRunner.query(`DROP TABLE "common"."states"`);
    await queryRunner.query(`DROP TABLE "common"."countries"`);
  }
}
