import { MigrationInterface, QueryRunner } from 'typeorm';

export class StaffLastnameOptional1788415951293 implements MigrationInterface {
  name = 'StaffLastnameOptional1788415951293';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."staffs" ALTER COLUMN "lastname" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."staffs" ALTER COLUMN "lastname" SET NOT NULL`,
    );
  }
}
