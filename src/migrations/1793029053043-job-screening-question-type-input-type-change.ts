import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobScreeningQuestionTypeInputTypeChange1793029053043 implements MigrationInterface {
  name = 'JobScreeningQuestionTypeInputTypeChange1793029053043';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_types" DROP COLUMN "input_type"`,
    );
    await queryRunner.query(
      `CREATE TYPE "job"."job_screening_question_types_input_type_enum" AS ENUM('boolean', 'date', 'numeric', 'radio', 'checkbox')`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_types" ADD "input_type" "job"."job_screening_question_types_input_type_enum" NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_types" DROP COLUMN "input_type"`,
    );
    await queryRunner.query(
      `DROP TYPE "job"."job_screening_question_types_input_type_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_question_types" ADD "input_type" character varying(255) NOT NULL`,
    );
  }
}
