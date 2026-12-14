import { MigrationInterface, QueryRunner } from 'typeorm';

export class SchoolsSectorGradesContactSocial1796830440595 implements MigrationInterface {
  name = 'SchoolsSectorGradesContactSocial1796830440595';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Sector takes over public/private from type.
    await queryRunner.query(
      `CREATE TYPE "school"."schools_sector_enum" AS ENUM('public', 'private')`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" ADD "sector" "school"."schools_sector_enum"`,
    );
    await queryRunner.query(
      `UPDATE "school"."schools" SET "sector" = CASE "type"::text WHEN 'private' THEN 'private'::"school"."schools_sector_enum" ELSE 'public'::"school"."schools_sector_enum" END WHERE "type" IS NOT NULL`,
    );

    // Type becomes the kind of school; public and private schools are traditional,
    // and a school without a type keeps none.
    await queryRunner.query(
      `ALTER TYPE "school"."schools_type_enum" RENAME TO "schools_type_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "school"."schools_type_enum" AS ENUM('traditional', 'charter', 'magnet', 'special_education', 'alternative', 'vocational', 'online')`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" ALTER COLUMN "type" TYPE "school"."schools_type_enum" USING (CASE "type"::text WHEN 'charter' THEN 'charter' WHEN 'public' THEN 'traditional' WHEN 'private' THEN 'traditional' END)::"school"."schools_type_enum"`,
    );
    await queryRunner.query(`DROP TYPE "school"."schools_type_enum_old"`);

    await queryRunner.query(
      `CREATE TYPE "school"."schools_grade_enum" AS ENUM('pre_k', 'kindergarten', 'grade_1', 'grade_2', 'grade_3', 'grade_4', 'grade_5', 'grade_6', 'grade_7', 'grade_8', 'grade_9', 'grade_10', 'grade_11', 'grade_12')`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" ADD "lowest_grade" "school"."schools_grade_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" ADD "highest_grade" "school"."schools_grade_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" ADD CONSTRAINT "CHK_SCHOOL_SCHOOLS_GRADE_RANGE" CHECK ("lowest_grade" <= "highest_grade")`,
    );

    await queryRunner.query(
      `ALTER TABLE "school"."schools" ADD "contact_email" character varying(255)`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" ADD "facebook_url" text`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" ADD "instagram_url" text`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" ADD "linkedin_url" text`,
    );
    await queryRunner.query(`ALTER TABLE "school"."schools" ADD "x_url" text`);
    await queryRunner.query(
      `ALTER TABLE "school"."schools" ADD "youtube_url" text`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "school"."schools" DROP COLUMN "youtube_url"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" DROP COLUMN "x_url"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" DROP COLUMN "linkedin_url"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" DROP COLUMN "instagram_url"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" DROP COLUMN "facebook_url"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" DROP COLUMN "contact_email"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" DROP CONSTRAINT "CHK_SCHOOL_SCHOOLS_GRADE_RANGE"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" DROP COLUMN "highest_grade"`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" DROP COLUMN "lowest_grade"`,
    );
    await queryRunner.query(`DROP TYPE "school"."schools_grade_enum"`);

    // Back to public/charter/private: charter stays, the rest take the sector.
    await queryRunner.query(
      `ALTER TYPE "school"."schools_type_enum" RENAME TO "schools_type_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "school"."schools_type_enum" AS ENUM('public', 'charter', 'private')`,
    );
    await queryRunner.query(
      `ALTER TABLE "school"."schools" ALTER COLUMN "type" TYPE "school"."schools_type_enum" USING (CASE WHEN "type" IS NULL THEN NULL WHEN "type"::text = 'charter' THEN 'charter' WHEN "sector"::text = 'private' THEN 'private' ELSE 'public' END)::"school"."schools_type_enum"`,
    );
    await queryRunner.query(`DROP TYPE "school"."schools_type_enum_old"`);

    await queryRunner.query(
      `ALTER TABLE "school"."schools" DROP COLUMN "sector"`,
    );
    await queryRunner.query(`DROP TYPE "school"."schools_sector_enum"`);
  }
}
