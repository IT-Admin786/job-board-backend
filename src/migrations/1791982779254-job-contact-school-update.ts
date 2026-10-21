import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobContactSchoolUpdate1791982779254 implements MigrationInterface {
  name = 'JobContactSchoolUpdate1791982779254';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD "school_id" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD "unverified_school_name" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP CONSTRAINT "FK_facd391c6e742bb0ff842525cce"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ALTER COLUMN "school_id" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD CONSTRAINT "FK_facd391c6e742bb0ff842525cce" FOREIGN KEY ("school_id") REFERENCES "school"."schools"("school_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP CONSTRAINT "FK_facd391c6e742bb0ff842525cce"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ALTER COLUMN "school_id" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD CONSTRAINT "FK_facd391c6e742bb0ff842525cce" FOREIGN KEY ("school_id") REFERENCES "school"."schools"("school_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP COLUMN "unverified_school_name"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP COLUMN "school_id"`,
    );
  }
}
