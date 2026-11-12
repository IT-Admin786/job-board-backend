import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobProfileCategory1794288780054 implements MigrationInterface {
  name = 'JobProfileCategory1794288780054';

  // The column stays nullable so existing profiles survive; the API requires a
  // category for every profile created from now on.
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_profiles" ADD "job_category_id" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_profiles" ADD CONSTRAINT "FK_c8768da27e71e5076ef687d1223" FOREIGN KEY ("job_category_id") REFERENCES "job"."job-categories"("job_category_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_profiles" DROP CONSTRAINT "FK_c8768da27e71e5076ef687d1223"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_profiles" DROP COLUMN "job_category_id"`,
    );
  }
}
