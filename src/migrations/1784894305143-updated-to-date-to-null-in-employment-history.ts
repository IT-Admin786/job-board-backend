import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdatedToDateToNullInEmploymentHistory1784894305143 implements MigrationInterface {
  name = 'UpdatedToDateToNullInEmploymentHistory1784894305143';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_employment_histories" ALTER COLUMN "to_date" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_employment_histories" ALTER COLUMN "to_date" SET NOT NULL`,
    );
  }
}
