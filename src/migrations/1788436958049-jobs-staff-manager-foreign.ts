import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobsStaffManagerForeign1788436958049 implements MigrationInterface {
  name = 'JobsStaffManagerForeign1788436958049';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP CONSTRAINT "FK_d962373c64580012fd8d60ac5c2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP COLUMN "staffManagerStaffId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD CONSTRAINT "FK_3b06eeb7a421eb453b6d64b4b92" FOREIGN KEY ("staff_manager_id") REFERENCES "auth"."staffs"("staff_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP CONSTRAINT "FK_3b06eeb7a421eb453b6d64b4b92"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "staffManagerStaffId" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD CONSTRAINT "FK_d962373c64580012fd8d60ac5c2" FOREIGN KEY ("staffManagerStaffId") REFERENCES "auth"."staffs"("staff_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }
}
