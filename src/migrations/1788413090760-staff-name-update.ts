import { MigrationInterface, QueryRunner } from 'typeorm';

export class StaffNameUpdate1788413090760 implements MigrationInterface {
  name = 'StaffNameUpdate1788413090760';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "auth"."staffs" DROP COLUMN "name"`);
    await queryRunner.query(
      `ALTER TABLE "auth"."staffs" ADD "firstname" character varying(100) NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."staffs" ADD "lastname" character varying(100) NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "staffManagerStaffId" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD CONSTRAINT "FK_d962373c64580012fd8d60ac5c2" FOREIGN KEY ("staffManagerStaffId") REFERENCES "auth"."staffs"("staff_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP CONSTRAINT "FK_d962373c64580012fd8d60ac5c2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP COLUMN "staffManagerStaffId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."staffs" DROP COLUMN "lastname"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."staffs" DROP COLUMN "firstname"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."staffs" ADD "name" character varying(100) NOT NULL`,
    );
  }
}
