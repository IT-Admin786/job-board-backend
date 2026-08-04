import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdatedOnDeleteRelations1784888454241 implements MigrationInterface {
  name = 'UpdatedOnDeleteRelations1784888454241';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_benefits" DROP CONSTRAINT "FK_fca8e61e5f019b4b0d1c829f512"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_types" DROP CONSTRAINT "FK_dfaeda15a8dd2df86b8de4e9adb"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_languages" DROP CONSTRAINT "FK_cd9bfa71564f7bbd6ec4f912e13"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP CONSTRAINT "FK_8f9769aed12ab3b3c530b14c5ca"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" DROP CONSTRAINT "FK_44ce15834cce71bc4a50deb07e1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" DROP CONSTRAINT "FK_e09e254c1a3c8018345ed7a53ef"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_benefits" ADD CONSTRAINT "FK_fca8e61e5f019b4b0d1c829f512" FOREIGN KEY ("benefit_id") REFERENCES "job"."benefits"("benefit_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_types" ADD CONSTRAINT "FK_dfaeda15a8dd2df86b8de4e9adb" FOREIGN KEY ("type_id") REFERENCES "job"."types"("type_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_languages" ADD CONSTRAINT "FK_cd9bfa71564f7bbd6ec4f912e13" FOREIGN KEY ("language_id") REFERENCES "common"."languages"("language_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD CONSTRAINT "FK_8f9769aed12ab3b3c530b14c5ca" FOREIGN KEY ("recruitment_timeline_id") REFERENCES "job"."job_recruitment_timelines"("job_recruitment_timeline_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" ADD CONSTRAINT "FK_e09e254c1a3c8018345ed7a53ef" FOREIGN KEY ("certification_area_id") REFERENCES "common"."certification_areas"("certification_area_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" ADD CONSTRAINT "FK_44ce15834cce71bc4a50deb07e1" FOREIGN KEY ("certification_area_type_id") REFERENCES "common"."certification_area_types"("certification_area_type_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" DROP CONSTRAINT "FK_44ce15834cce71bc4a50deb07e1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" DROP CONSTRAINT "FK_e09e254c1a3c8018345ed7a53ef"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP CONSTRAINT "FK_8f9769aed12ab3b3c530b14c5ca"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_languages" DROP CONSTRAINT "FK_cd9bfa71564f7bbd6ec4f912e13"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_types" DROP CONSTRAINT "FK_dfaeda15a8dd2df86b8de4e9adb"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_benefits" DROP CONSTRAINT "FK_fca8e61e5f019b4b0d1c829f512"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" ADD CONSTRAINT "FK_e09e254c1a3c8018345ed7a53ef" FOREIGN KEY ("certification_area_id") REFERENCES "common"."certification_areas"("certification_area_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_certifications" ADD CONSTRAINT "FK_44ce15834cce71bc4a50deb07e1" FOREIGN KEY ("certification_area_type_id") REFERENCES "common"."certification_area_types"("certification_area_type_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD CONSTRAINT "FK_8f9769aed12ab3b3c530b14c5ca" FOREIGN KEY ("recruitment_timeline_id") REFERENCES "job"."job_recruitment_timelines"("job_recruitment_timeline_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_languages" ADD CONSTRAINT "FK_cd9bfa71564f7bbd6ec4f912e13" FOREIGN KEY ("language_id") REFERENCES "common"."languages"("language_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_types" ADD CONSTRAINT "FK_dfaeda15a8dd2df86b8de4e9adb" FOREIGN KEY ("type_id") REFERENCES "job"."types"("type_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_benefits" ADD CONSTRAINT "FK_fca8e61e5f019b4b0d1c829f512" FOREIGN KEY ("benefit_id") REFERENCES "job"."benefits"("benefit_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }
}
