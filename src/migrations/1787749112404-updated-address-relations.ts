import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdatedAddressRelations1787749112404 implements MigrationInterface {
  name = 'UpdatedAddressRelations1787749112404';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" DROP CONSTRAINT "FK_a01c23f48c1bd81a1790e7a6724"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" DROP COLUMN "districtDistrictId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_addresses" ALTER COLUMN "address_line_1" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" ALTER COLUMN "address_line_1" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" ALTER COLUMN "address_line_1" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" ALTER COLUMN "address_line_1" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" ALTER COLUMN "address_line_1" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_references" ALTER COLUMN "address_line_1" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."districts" ADD "address_id" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."districts" ADD CONSTRAINT "FK_05895423f65069eaeb317a22b1b" FOREIGN KEY ("address_id") REFERENCES "school"."addresses"("address_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "school"."districts" DROP CONSTRAINT "FK_05895423f65069eaeb317a22b1b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."districts" DROP COLUMN "address_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_references" ALTER COLUMN "address_line_1" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_application_addresses" ALTER COLUMN "address_line_1" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_addresses" ALTER COLUMN "address_line_1" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_references" ALTER COLUMN "address_line_1" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" ALTER COLUMN "address_line_1" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_addresses" ALTER COLUMN "address_line_1" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" ADD "districtDistrictId" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."addresses" ADD CONSTRAINT "FK_a01c23f48c1bd81a1790e7a6724" FOREIGN KEY ("districtDistrictId") REFERENCES "school"."districts"("district_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
