import { MigrationInterface, QueryRunner } from 'typeorm';

export class MergeJobDescriptionSections1794549112728 implements MigrationInterface {
  name = 'MergeJobDescriptionSections1794549112728';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Fold the section columns into description, each under its own heading
    await queryRunner.query(`
            UPDATE "job"."jobs" SET "description" = NULLIF(CONCAT(
                COALESCE("description", ''),
                CASE WHEN NULLIF(TRIM("responsibilities"), '') IS NOT NULL THEN '<h3>Responsibilities</h3>' || "responsibilities" ELSE '' END,
                CASE WHEN NULLIF(TRIM("requirements"), '') IS NOT NULL THEN '<h3>Requirements</h3>' || "requirements" ELSE '' END,
                CASE WHEN NULLIF(TRIM("preferred_qualifications"), '') IS NOT NULL THEN '<h3>Preferred Qualifications</h3>' || "preferred_qualifications" ELSE '' END,
                CASE WHEN NULLIF(TRIM("work_schedule"), '') IS NOT NULL THEN '<h3>Work Schedule</h3>' || "work_schedule" ELSE '' END,
                CASE WHEN NULLIF(TRIM("benefits"), '') IS NOT NULL THEN '<h3>Benefits</h3>' || "benefits" ELSE '' END
            ), '')
        `);
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP COLUMN "responsibilities"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP COLUMN "requirements"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP COLUMN "preferred_qualifications"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP COLUMN "work_schedule"`,
    );
    await queryRunner.query(`ALTER TABLE "job"."jobs" DROP COLUMN "benefits"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "job"."jobs" ADD "benefits" text`);
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "work_schedule" text`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "preferred_qualifications" text`,
    );
    await queryRunner.query(`ALTER TABLE "job"."jobs" ADD "requirements" text`);
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD "responsibilities" text`,
    );
  }
}
