import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddressLabelUniqueDeletedAtFilter1797838941377 implements MigrationInterface {
  name = 'AddressLabelUniqueDeletedAtFilter1797838941377';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "auth"."IDX_95996fe15cc35ebbe9edfe5aac"`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_e45bf6a8060aa4a84234adae22" ON "auth"."contact_addresses"  ("contact_id", "label") WHERE deleted_at IS NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "auth"."IDX_e45bf6a8060aa4a84234adae22"`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_95996fe15cc35ebbe9edfe5aac" ON "auth"."contact_addresses" USING btree ("contact_id", "label") `,
    );
  }
}
