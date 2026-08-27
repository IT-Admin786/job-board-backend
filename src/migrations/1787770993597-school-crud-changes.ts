import { MigrationInterface, QueryRunner } from 'typeorm';

export class SchoolCrudChanges1787770993597 implements MigrationInterface {
  name = 'SchoolCrudChanges1787770993597';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "school"."schools" DROP COLUMN "contact_mobile_country_code"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" ADD "address_id" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" ADD CONSTRAINT "UQ_150b12170135ff067a24ea270dc" UNIQUE ("slug")`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" ADD CONSTRAINT "FK_c64d9cf14d26a8b2497fe2f3005" FOREIGN KEY ("address_id") REFERENCES "school"."addresses"("address_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "school"."schools" DROP CONSTRAINT "FK_c64d9cf14d26a8b2497fe2f3005"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" DROP CONSTRAINT "UQ_150b12170135ff067a24ea270dc"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" DROP COLUMN "address_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" ADD "contact_mobile_country_code" character varying(10)`,
    );
  }
}
