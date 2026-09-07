import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdatedRoleTable1787213659741 implements MigrationInterface {
  name = 'UpdatedRoleTable1787213659741';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP CONSTRAINT "FK_fc23dd846245e7980616823fd3f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP COLUMN "roleRoleId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD CONSTRAINT "FK_a1da15917ab65cf4df1df941468" FOREIGN KEY ("role_id") REFERENCES "auth"."roles"("role_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" DROP CONSTRAINT "FK_a1da15917ab65cf4df1df941468"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD "roleRoleId" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ADD CONSTRAINT "FK_fc23dd846245e7980616823fd3f" FOREIGN KEY ("roleRoleId") REFERENCES "auth"."roles"("role_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
