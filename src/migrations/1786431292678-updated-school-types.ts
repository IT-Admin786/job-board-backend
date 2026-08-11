import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdatedSchoolTypes1786431292678 implements MigrationInterface {
  name = 'UpdatedSchoolTypes1786431292678';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "common"."school_types" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."school_types" ADD "updated_at" TIMESTAMP DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."school_types" ADD "deleted_at" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "common"."school_types" DROP COLUMN "deleted_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."school_types" DROP COLUMN "updated_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."school_types" DROP COLUMN "created_at"`,
    );
  }
}
