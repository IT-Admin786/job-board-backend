import { MigrationInterface, QueryRunner } from 'typeorm';

export class SchoolVerifiedAt1794400000000 implements MigrationInterface {
  name = 'SchoolVerifiedAt1794400000000';

  // Existing schools were all added by staff, so they count as verified now.
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "school"."schools" ADD "verified_at" TIMESTAMP DEFAULT now()`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "school"."schools" DROP COLUMN "verified_at"`,
    );
  }
}
