import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobsAddressUpdate1787816555674 implements MigrationInterface {
  name = 'JobsAddressUpdate1787816555674';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP CONSTRAINT "FK_f89dc71b1e2c865f534050551e8"`,
    );
    await queryRunner.query(`DROP TABLE "job"."job_addresses"`);
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD CONSTRAINT "FK_f89dc71b1e2c865f534050551e8" FOREIGN KEY ("address_id") REFERENCES "school"."addresses"("address_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" DROP CONSTRAINT "FK_f89dc71b1e2c865f534050551e8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job"."jobs" ADD CONSTRAINT "FK_f89dc71b1e2c865f534050551e8" FOREIGN KEY ("address_id") REFERENCES "job"."job_addresses"("job_address_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }
}
