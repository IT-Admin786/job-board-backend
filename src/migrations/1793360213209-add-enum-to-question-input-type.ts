import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddEnumToQuestionInputType1793360213209 implements MigrationInterface {
  name = 'AddEnumToQuestionInputType1793360213209';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" DROP COLUMN "question_input_type"`,
    );
    await queryRunner.query(
      `CREATE TYPE "job"."job_screening_questions_question_input_type_enum" AS ENUM('boolean', 'date', 'numeric', 'radio', 'checkbox')`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" ADD "question_input_type" "job"."job_screening_questions_question_input_type_enum" NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" DROP COLUMN "question_input_type"`,
    );
    await queryRunner.query(
      `DROP TYPE "job"."job_screening_questions_question_input_type_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_screening_questions" ADD "question_input_type" character varying(255) NOT NULL`,
    );
  }
}
