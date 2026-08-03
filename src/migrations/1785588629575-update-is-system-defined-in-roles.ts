import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateIsSystemDefinedInRoles1785588629575 implements MigrationInterface {
  name = 'UpdateIsSystemDefinedInRoles1785588629575';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."roles" ALTER COLUMN "is_system_defined" SET DEFAULT true`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" ADD CONSTRAINT "FK_29fef0d3138a2a7c2b7ae70e8a7" FOREIGN KEY ("school_id") REFERENCES "school"."schools"("school_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" ADD CONSTRAINT "FK_8a181f048dbbaa90e289722cbd8" FOREIGN KEY ("school_type_id") REFERENCES "common"."school_types"("school_type_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" DROP CONSTRAINT "FK_8a181f048dbbaa90e289722cbd8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_educations" DROP CONSTRAINT "FK_29fef0d3138a2a7c2b7ae70e8a7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."roles" ALTER COLUMN "is_system_defined" DROP DEFAULT`,
    );
  }
}
