import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAuthStaffsTable1788352108226 implements MigrationInterface {
  name = 'CreateAuthStaffsTable1788352108226';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "auth"."staffs" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "staff_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "staff_role_id" uuid NOT NULL, "firstname" character varying(100) NOT NULL, "lastname" character varying(100) NOT NULL, "email" character varying(255) NOT NULL, "password_hash" character varying(255) NOT NULL, "profile_url" text, "deactivated_at" TIMESTAMP, CONSTRAINT "PK_c5792fc4d97af208e54e6c92c27" PRIMARY KEY ("staff_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_STAFFS_DELETED_AT" ON "auth"."staffs"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_ACTIVE_STAFF_EMAIL" ON "auth"."staffs"  ("email") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."staffs" ADD CONSTRAINT "FK_4b081f08775314789a7e09815fe" FOREIGN KEY ("staff_role_id") REFERENCES "auth"."staff_roles"("staff_role_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."staffs" DROP CONSTRAINT "FK_4b081f08775314789a7e09815fe"`,
    );
    await queryRunner.query(`DROP INDEX "auth"."UQ_ACTIVE_STAFF_EMAIL"`);
    await queryRunner.query(`DROP INDEX "auth"."IDX_STAFFS_DELETED_AT"`);
    await queryRunner.query(`DROP TABLE "auth"."staffs"`);
  }
}
