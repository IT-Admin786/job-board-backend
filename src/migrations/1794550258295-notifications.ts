import { MigrationInterface, QueryRunner } from 'typeorm';

export class Notifications1794550258295 implements MigrationInterface {
  name = 'Notifications1794550258295';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "common"."notifications_type_enum" AS ENUM('job_application_received', 'job_application_confirmation', 'job_application_status_changed')`,
    );
    await queryRunner.query(
      `CREATE TABLE "common"."notifications" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "notification_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "type" "common"."notifications_type_enum" NOT NULL, "contact_id" uuid, "staff_id" uuid, "title" character varying(255) NOT NULL, "body" text, "data" jsonb, "read_at" TIMESTAMP, CONSTRAINT "CHK_NOTIFICATIONS_RECIPIENT" CHECK (("contact_id" IS NOT NULL) <> ("staff_id" IS NOT NULL)), CONSTRAINT "PK_eaedfe19f0f765d26afafa85956" PRIMARY KEY ("notification_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_NOTIFICATIONS_STAFF_ID_READ_AT" ON "common"."notifications" ("staff_id", "read_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_NOTIFICATIONS_CONTACT_ID_READ_AT" ON "common"."notifications" ("contact_id", "read_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_NOTIFICATIONS_DELETED_AT" ON "common"."notifications" ("deleted_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."notifications" ADD CONSTRAINT "FK_b31b48eb76781a67663a1f70b0d" FOREIGN KEY ("contact_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."notifications" ADD CONSTRAINT "FK_98ae1667da575e27d7ef958a2ad" FOREIGN KEY ("staff_id") REFERENCES "auth"."staffs"("staff_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "common"."notifications" DROP CONSTRAINT "FK_98ae1667da575e27d7ef958a2ad"`,
    );
    await queryRunner.query(
      `ALTER TABLE "common"."notifications" DROP CONSTRAINT "FK_b31b48eb76781a67663a1f70b0d"`,
    );
    await queryRunner.query(
      `DROP INDEX "common"."IDX_NOTIFICATIONS_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "common"."IDX_NOTIFICATIONS_CONTACT_ID_READ_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "common"."IDX_NOTIFICATIONS_STAFF_ID_READ_AT"`,
    );
    await queryRunner.query(`DROP TABLE "common"."notifications"`);
    await queryRunner.query(`DROP TYPE "common"."notifications_type_enum"`);
  }
}
