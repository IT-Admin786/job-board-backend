import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAuthStaffRolesTable1788334303650 implements MigrationInterface {
  name = 'CreateAuthStaffRolesTable1788334303650';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "auth"."staff_roles" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "staff_role_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(100) NOT NULL, "description" text, "priority" integer NOT NULL DEFAULT '0', "is_system_defined" boolean NOT NULL DEFAULT true, "deactivated_at" TIMESTAMP, CONSTRAINT "UQ_49d9902643ef256071ff1d66210" UNIQUE ("name"), CONSTRAINT "PK_03e065c86c487ca3f8ba02193a9" PRIMARY KEY ("staff_role_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_STAFF_ROLES_DELETED_AT" ON "auth"."staff_roles"  ("deleted_at") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "auth"."IDX_STAFF_ROLES_DELETED_AT"`);
    await queryRunner.query(`DROP TABLE "auth"."staff_roles"`);
  }
}
