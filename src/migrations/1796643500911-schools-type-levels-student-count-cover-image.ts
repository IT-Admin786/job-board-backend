import { MigrationInterface, QueryRunner } from 'typeorm';

export class SchoolsTypeLevelsStudentCountCoverImage1796643500911 implements MigrationInterface {
  name = 'SchoolsTypeLevelsStudentCountCoverImage1796643500911';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "school"."schools_type_enum" AS ENUM('public', 'charter', 'private')`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" ADD "type" "school"."schools_type_enum"`,
    );
    await queryRunner.query(
      `CREATE TYPE "school"."schools_levels_enum" AS ENUM('elementary', 'middle', 'high', 'k_12')`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" ADD "levels" "school"."schools_levels_enum" array NOT NULL DEFAULT '{}'`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" ADD "student_count" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" ADD "cover_image_url" text`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "school"."schools" DROP COLUMN "cover_image_url"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" DROP COLUMN "student_count"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" DROP COLUMN "levels"`,
    );
    await queryRunner.query(`DROP TYPE "school"."schools_levels_enum"`);
    await queryRunner.query(
      `ALTER TABLE "school"."schools" DROP COLUMN "type"`,
    );
    await queryRunner.query(`DROP TYPE "school"."schools_type_enum"`);
  }
}
