import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCommonCountryStateCityTables1784535281130 implements MigrationInterface {
  name = 'CreateCommonCountryStateCityTables1784535281130';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "common"."countries" ("country_id" SERIAL NOT NULL, "name" character varying(100) NOT NULL, "iso2_code" character varying(2) NOT NULL, "iso3_code" character varying(3) NOT NULL, "phone_code" character varying(20) NOT NULL, "currency_code" character varying(3) NOT NULL, "timezone" character varying(100), "deactivated_at" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), CONSTRAINT "UQ_a43211da7bd4915eefc66aad21d" UNIQUE ("iso2_code"), CONSTRAINT "UQ_1266c691dbbda998db83d8213c2" UNIQUE ("iso3_code"), CONSTRAINT "UQ_af6d450c5753c16432433e64035" UNIQUE ("phone_code"), CONSTRAINT "UQ_990cdb8283f04fff6495d013524" UNIQUE ("currency_code"), CONSTRAINT "PK_9886b09af4b4724d595b2e3923c" PRIMARY KEY ("country_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "common"."states" ("state_id" SERIAL NOT NULL, "name" character varying(100) NOT NULL, "code" character varying(10), "country_id" integer NOT NULL, "deactivated_at" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), CONSTRAINT "PK_ff33a640e169fce04a8a13d8c6a" PRIMARY KEY ("state_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "common"."cities" ("city_id" SERIAL NOT NULL, "name" character varying(100) NOT NULL, "state_id" integer NOT NULL, "code" character varying(10), "deactivated_at" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), CONSTRAINT "PK_2cea114a4d9e4edb1a69d4eb079" PRIMARY KEY ("city_id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."states" ADD CONSTRAINT "FK_f3bbd0bc19bb6d8a887add08461" FOREIGN KEY ("country_id") REFERENCES "common"."countries"("country_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."cities" ADD CONSTRAINT "FK_1229b56aa12cae674b824fccd13" FOREIGN KEY ("state_id") REFERENCES "common"."states"("state_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "common"."cities" DROP CONSTRAINT "FK_1229b56aa12cae674b824fccd13"`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."states" DROP CONSTRAINT "FK_f3bbd0bc19bb6d8a887add08461"`,
    );
    await queryRunner.query(`DROP TABLE "common"."cities"`);
    await queryRunner.query(`DROP TABLE "common"."states"`);
    await queryRunner.query(`DROP TABLE "common"."countries"`);
  }
}
