import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateJobApplicationAddressesTable1784807524596 implements MigrationInterface {
  name = 'CreateJobApplicationAddressesTable1784807524596';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "job"."job_application_addresses" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "label" character varying(255) NOT NULL, "address_line_1" text NOT NULL, "address_line_2" text, "country_id" integer NOT NULL, "state_id" integer NOT NULL, "city_id" integer NOT NULL, "zip_code" character varying(10) NOT NULL, "location" geography(Point,4326), "job_application_address_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "job_application_id" uuid NOT NULL, CONSTRAINT "PK_c97f133aba66d72a518b562b316" PRIMARY KEY ("job_application_address_id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" ADD CONSTRAINT "FK_7ca7ec61456a370c56cac132c98" FOREIGN KEY ("job_application_id") REFERENCES "job"."job_applications"("job_application_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" DROP CONSTRAINT "FK_7ca7ec61456a370c56cac132c98"`,
    );
    await queryRunner.query(`DROP TABLE "job"."job_application_addresses"`);
  }
}
