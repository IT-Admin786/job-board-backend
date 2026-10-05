import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobApplicationResumeEdit1791197820033 implements MigrationInterface {
  name = 'JobApplicationResumeEdit1791197820033';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" DROP COLUMN "cover_letter"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ADD "resume_id" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ADD CONSTRAINT "UQ_a6fbcb5a562d99321e5f5492521" UNIQUE ("resume_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ADD "cover_letter_id" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ADD CONSTRAINT "UQ_180efb15b8e00a4f36fd86bf603" UNIQUE ("cover_letter_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ADD CONSTRAINT "FK_180efb15b8e00a4f36fd86bf603" FOREIGN KEY ("cover_letter_id") REFERENCES "job"."job_attachments"("job_attachment_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ADD CONSTRAINT "FK_a6fbcb5a562d99321e5f5492521" FOREIGN KEY ("resume_id") REFERENCES "job"."job_attachments"("job_attachment_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" DROP CONSTRAINT "FK_a6fbcb5a562d99321e5f5492521"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" DROP CONSTRAINT "FK_180efb15b8e00a4f36fd86bf603"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" DROP CONSTRAINT "UQ_180efb15b8e00a4f36fd86bf603"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" DROP COLUMN "cover_letter_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" DROP CONSTRAINT "UQ_a6fbcb5a562d99321e5f5492521"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" DROP COLUMN "resume_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ADD "cover_letter" text`,
    );
  }
}
