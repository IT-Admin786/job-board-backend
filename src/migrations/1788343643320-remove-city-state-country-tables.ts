import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveCityStateCountryTables1788343643320 implements MigrationInterface {
  name = 'RemoveCityStateCountryTables1788343643320';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const tables = [
      'job.job_application_addresses',
      'job.job_references',
      'auth.contact_addresses',
      'school.addresses',
      'auth.contact_references',
    ];

    // Add the new string columns nullable first so existing rows can be backfilled.
    for (const table of tables) {
      const [schema, name] = table.split('.');
      await queryRunner.query(
        `ALTER TABLE "${schema}"."${name}" ADD "country" character varying(100)`,
      );
      await queryRunner.query(
        `ALTER TABLE "${schema}"."${name}" ADD "state" character varying(100)`,
      );
      await queryRunner.query(
        `ALTER TABLE "${schema}"."${name}" ADD "city" character varying(100)`,
      );
    }

    // Backfill from the existing FK ids before the referenced tables are dropped.
    for (const table of tables) {
      const [schema, name] = table.split('.');
      await queryRunner.query(
        `UPDATE "${schema}"."${name}" t SET "country" = c.name FROM "common"."countries" c WHERE t.country_id = c.country_id`,
      );
      await queryRunner.query(
        `UPDATE "${schema}"."${name}" t SET "state" = s.name FROM "common"."states" s WHERE t.state_id = s.state_id`,
      );
      await queryRunner.query(
        `UPDATE "${schema}"."${name}" t SET "city" = ci.name FROM "common"."cities" ci WHERE t.city_id = ci.city_id`,
      );
    }

    for (const table of tables) {
      const [schema, name] = table.split('.');
      await queryRunner.query(
        `ALTER TABLE "${schema}"."${name}" ALTER COLUMN "country" SET NOT NULL`,
      );
      await queryRunner.query(
        `ALTER TABLE "${schema}"."${name}" ALTER COLUMN "state" SET NOT NULL`,
      );
      await queryRunner.query(
        `ALTER TABLE "${schema}"."${name}" ALTER COLUMN "city" SET NOT NULL`,
      );
    }

    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" DROP CONSTRAINT "FK_1b504c97c9780d85c9af4bfd376"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" DROP CONSTRAINT "FK_508a8c7b4c74aa757de7ec975c2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" DROP CONSTRAINT "FK_7e6e26a2975be460965f7af1a3e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" DROP CONSTRAINT "FK_36485b7f941b6d47788ed606264"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" DROP CONSTRAINT "FK_7df13201a59f67137a6c78e3187"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" DROP CONSTRAINT "FK_e705a7da08f1dbcee9f1488630d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" DROP CONSTRAINT "FK_7a09eedbe103fab90c2890e525e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" DROP CONSTRAINT "FK_98e1ca336038167c7eb48c02582"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" DROP CONSTRAINT "FK_baebeb388634106e4cbb46192b9"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" DROP CONSTRAINT "FK_5a0cfcffaa1b3d4db0466745e2e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" DROP CONSTRAINT "FK_80c35f168845309d1d1c7c0505e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" DROP CONSTRAINT "FK_cee03a3d5f2a8f1bf9a2399026f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" DROP COLUMN "country_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" DROP COLUMN "state_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" DROP COLUMN "city_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_references" DROP COLUMN "country_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_references" DROP COLUMN "state_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_references" DROP COLUMN "city_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" DROP COLUMN "country_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" DROP COLUMN "state_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" DROP COLUMN "city_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" DROP COLUMN "country_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" DROP COLUMN "state_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" DROP COLUMN "city_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" DROP COLUMN "country_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" DROP COLUMN "state_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" DROP COLUMN "city_id"`,
    );
    // Orphaned legacy table (superseded by school.addresses, no entity, empty) — its FKs
    // to common.countries/states/cities would otherwise block dropping those tables.
    await queryRunner.query(
      `DROP TABLE IF EXISTS "school"."district_addresses"`,
    );

    await queryRunner.query(`DROP TABLE IF EXISTS "common"."cities"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "common"."states"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "common"."countries"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Note: recreates empty tables with the schema as of migration 1785156546286;
    // dropped rows from common.countries/states/cities are not restored.
    await queryRunner.query(
      `CREATE TABLE "common"."countries" ("country_id" SERIAL NOT NULL, "name" character varying(100) NOT NULL, "iso2_code" character varying(2), "iso3_code" character varying(3), "phone_code" character varying(20) NOT NULL, "currency_code" character varying(3) NOT NULL, "timezone" character varying(100), "deactivated_at" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, CONSTRAINT "UQ_a43211da7bd4915eefc66aad21d" UNIQUE ("iso2_code"), CONSTRAINT "UQ_1266c691dbbda998db83d8213c2" UNIQUE ("iso3_code"), CONSTRAINT "UQ_af6d450c5753c16432433e64035" UNIQUE ("phone_code"), CONSTRAINT "UQ_990cdb8283f04fff6495d013524" UNIQUE ("currency_code"), CONSTRAINT "UQ_fa1376321185575cf2226b1491d" UNIQUE ("name"), CONSTRAINT "PK_9886b09af4b4724d595b2e3923c" PRIMARY KEY ("country_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "common"."states" ("state_id" SERIAL NOT NULL, "name" character varying(100) NOT NULL, "code" character varying(10), "country_id" integer NOT NULL, "deactivated_at" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, CONSTRAINT "UQ_b8af4194277281dcfe08be42643" UNIQUE ("code"), CONSTRAINT "UQ_COMMON_STATES_COUNTRY_ID_NAME" UNIQUE ("country_id", "name"), CONSTRAINT "PK_ff33a640e169fce04a8a13d8c6a" PRIMARY KEY ("state_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "common"."cities" ("city_id" SERIAL NOT NULL, "name" character varying(100) NOT NULL, "state_id" integer NOT NULL, "code" character varying(10), "deactivated_at" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, CONSTRAINT "UQ_COMMON_CITIES_STATE_ID_NAME" UNIQUE ("state_id", "name"), CONSTRAINT "PK_2cea114a4d9e4edb1a69d4eb079" PRIMARY KEY ("city_id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."states" ADD CONSTRAINT "FK_f3bbd0bc19bb6d8a887add08461" FOREIGN KEY ("country_id") REFERENCES "common"."countries"("country_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."cities" ADD CONSTRAINT "FK_1229b56aa12cae674b824fccd13" FOREIGN KEY ("state_id") REFERENCES "common"."states"("state_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_COMMON_COUNTRIES_DELETED_AT" ON "common"."countries" ("deleted_at")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_COMMON_STATES_DELETED_AT" ON "common"."states" ("deleted_at")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_COMMON_CITIES_DELETED_AT" ON "common"."cities" ("deleted_at")`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" DROP COLUMN "city"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" DROP COLUMN "state"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" DROP COLUMN "country"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" DROP COLUMN "city"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" DROP COLUMN "state"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" DROP COLUMN "country"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" DROP COLUMN "city"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" DROP COLUMN "state"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" DROP COLUMN "country"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_references" DROP COLUMN "city"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_references" DROP COLUMN "state"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_references" DROP COLUMN "country"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" DROP COLUMN "city"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" DROP COLUMN "state"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" DROP COLUMN "country"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" ADD "city_id" integer NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" ADD "state_id" integer NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" ADD "country_id" integer NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" ADD "city_id" integer NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" ADD "state_id" integer NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" ADD "country_id" integer NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" ADD "city_id" integer NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" ADD "state_id" integer NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" ADD "country_id" integer NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_references" ADD "city_id" integer NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_references" ADD "state_id" integer NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_references" ADD "country_id" integer NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" ADD "city_id" integer NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" ADD "state_id" integer NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" ADD "country_id" integer NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" ADD CONSTRAINT "FK_cee03a3d5f2a8f1bf9a2399026f" FOREIGN KEY ("country_id") REFERENCES "common"."countries"("country_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" ADD CONSTRAINT "FK_80c35f168845309d1d1c7c0505e" FOREIGN KEY ("state_id") REFERENCES "common"."states"("state_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" ADD CONSTRAINT "FK_5a0cfcffaa1b3d4db0466745e2e" FOREIGN KEY ("city_id") REFERENCES "common"."cities"("city_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" ADD CONSTRAINT "FK_baebeb388634106e4cbb46192b9" FOREIGN KEY ("city_id") REFERENCES "common"."cities"("city_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" ADD CONSTRAINT "FK_98e1ca336038167c7eb48c02582" FOREIGN KEY ("country_id") REFERENCES "common"."countries"("country_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" ADD CONSTRAINT "FK_7a09eedbe103fab90c2890e525e" FOREIGN KEY ("state_id") REFERENCES "common"."states"("state_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" ADD CONSTRAINT "FK_e705a7da08f1dbcee9f1488630d" FOREIGN KEY ("city_id") REFERENCES "common"."cities"("city_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" ADD CONSTRAINT "FK_7df13201a59f67137a6c78e3187" FOREIGN KEY ("state_id") REFERENCES "common"."states"("state_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" ADD CONSTRAINT "FK_36485b7f941b6d47788ed606264" FOREIGN KEY ("country_id") REFERENCES "common"."countries"("country_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" ADD CONSTRAINT "FK_7e6e26a2975be460965f7af1a3e" FOREIGN KEY ("country_id") REFERENCES "common"."countries"("country_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" ADD CONSTRAINT "FK_508a8c7b4c74aa757de7ec975c2" FOREIGN KEY ("state_id") REFERENCES "common"."states"("state_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" ADD CONSTRAINT "FK_1b504c97c9780d85c9af4bfd376" FOREIGN KEY ("city_id") REFERENCES "common"."cities"("city_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }
}
