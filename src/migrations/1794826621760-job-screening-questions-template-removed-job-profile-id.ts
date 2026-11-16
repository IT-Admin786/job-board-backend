import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobScreeningQuestionsTemplateRemovedJobProfileId1794826621760 implements MigrationInterface {
  name = 'JobScreeningQuestionsTemplateRemovedJobProfileId1794826621760';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_templates" DROP CONSTRAINT "FK_1dd37b1879cff5305462d0b0671"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_templates" DROP COLUMN "job_profile_id"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_templates" ADD "job_profile_id" uuid NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_templates" ADD CONSTRAINT "FK_1dd37b1879cff5305462d0b0671" FOREIGN KEY ("job_profile_id") REFERENCES "job"."job_profiles"("job_profile_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }
}
