import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddedContactReferenceCityStateAndCountry1784812012441 implements MigrationInterface {
  name = 'AddedContactReferenceCityStateAndCountry1784812012441';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" ADD CONSTRAINT "FK_cee03a3d5f2a8f1bf9a2399026f" FOREIGN KEY ("country_id") REFERENCES "common"."countries"("country_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" ADD CONSTRAINT "FK_80c35f168845309d1d1c7c0505e" FOREIGN KEY ("state_id") REFERENCES "common"."states"("state_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" ADD CONSTRAINT "FK_5a0cfcffaa1b3d4db0466745e2e" FOREIGN KEY ("city_id") REFERENCES "common"."cities"("city_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" DROP CONSTRAINT "FK_5a0cfcffaa1b3d4db0466745e2e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" DROP CONSTRAINT "FK_80c35f168845309d1d1c7c0505e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" DROP CONSTRAINT "FK_cee03a3d5f2a8f1bf9a2399026f"`,
    );
  }
}
