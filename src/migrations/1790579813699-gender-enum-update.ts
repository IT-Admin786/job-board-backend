import { MigrationInterface, QueryRunner } from 'typeorm';

export class GenderEnumUpdate1790579813699 implements MigrationInterface {
  name = 'GenderEnumUpdate1790579813699';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "auth"."contacts_gender_enum" ADD VALUE 'OTHER'`,
    );
    await queryRunner.query(
      `ALTER TYPE "job"."job_applications_gender_enum" ADD VALUE 'OTHER'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "job"."job_applications_gender_enum_old" AS ENUM('MALE', 'FEMALE', 'PREFER_NOT_TO_SAY')`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."job_applications" ALTER COLUMN "gender" TYPE "job"."job_applications_gender_enum_old" USING "gender"::"text"::"job"."job_applications_gender_enum_old"`,
    );
    await queryRunner.query(`DROP TYPE "job"."job_applications_gender_enum"`);
    await queryRunner.query(
      `ALTER TYPE "job"."job_applications_gender_enum_old" RENAME TO "job_applications_gender_enum"`,
    );
    await queryRunner.query(
      `CREATE TYPE "auth"."contacts_gender_enum_old" AS ENUM('MALE', 'FEMALE', 'PREFER_NOT_TO_SAY')`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ALTER COLUMN "gender" TYPE "auth"."contacts_gender_enum_old" USING "gender"::"text"::"auth"."contacts_gender_enum_old"`,
    );
    await queryRunner.query(`DROP TYPE "auth"."contacts_gender_enum"`);
    await queryRunner.query(
      `ALTER TYPE "auth"."contacts_gender_enum_old" RENAME TO "contacts_gender_enum"`,
    );
  }
}
