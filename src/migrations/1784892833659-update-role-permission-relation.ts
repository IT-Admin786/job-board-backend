import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateRolePermissionRelation1784892833659 implements MigrationInterface {
  name = 'UpdateRolePermissionRelation1784892833659';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."role_permissions" DROP CONSTRAINT "FK_178199805b901ccd220ab7740ec"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."role_permissions" DROP CONSTRAINT "FK_e9d4b3d78ded20617706f93a2f8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."role_permissions" ADD CONSTRAINT "FK_178199805b901ccd220ab7740ec" FOREIGN KEY ("role_id") REFERENCES "auth"."roles"("role_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."role_permissions" ADD CONSTRAINT "FK_e9d4b3d78ded20617706f93a2f8" FOREIGN KEY ("master_id") REFERENCES "common"."masters"("master_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."role_permissions" DROP CONSTRAINT "FK_e9d4b3d78ded20617706f93a2f8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."role_permissions" DROP CONSTRAINT "FK_178199805b901ccd220ab7740ec"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."role_permissions" ADD CONSTRAINT "FK_e9d4b3d78ded20617706f93a2f8" FOREIGN KEY ("master_id") REFERENCES "common"."masters"("master_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."role_permissions" ADD CONSTRAINT "FK_178199805b901ccd220ab7740ec" FOREIGN KEY ("role_id") REFERENCES "auth"."roles"("role_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
