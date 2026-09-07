import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobsSchoolForeign1788778345889 implements MigrationInterface {
  name = 'JobsSchoolForeign1788778345889';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD CONSTRAINT "FK_facd391c6e742bb0ff842525cce" FOREIGN KEY ("school_id") REFERENCES "school"."schools"("school_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP CONSTRAINT "FK_facd391c6e742bb0ff842525cce"`,
    );
  }
}
