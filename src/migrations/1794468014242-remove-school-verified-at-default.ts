import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveSchoolVerifiedAtDefault1794468014242 implements MigrationInterface {
  name = 'RemoveSchoolVerifiedAtDefault1794468014242';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "school"."schools" ALTER COLUMN "verified_at" DROP DEFAULT`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "school"."schools" ALTER COLUMN "verified_at" SET DEFAULT now()`,
    );
  }
}
