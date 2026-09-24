import { MigrationInterface, QueryRunner } from 'typeorm';

export class Sessions1790232671700 implements MigrationInterface {
  name = 'Sessions1790232671700';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "auth"."sessions" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "session_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "contact_id" uuid NOT NULL, "refresh_token_hash" character varying(255) NOT NULL, "expires_at" TIMESTAMP NOT NULL, "revoked_at" TIMESTAMP, CONSTRAINT "PK_9340188c93349808f10d1db74a8" PRIMARY KEY ("session_id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_SESSIONS_REFRESH_TOKEN_HASH" ON "auth"."sessions"  ("refresh_token_hash") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_SESSIONS_DELETED_AT" ON "auth"."sessions"  ("deleted_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."sessions" ADD CONSTRAINT "FK_1b00136d7555148fde9992da195" FOREIGN KEY ("contact_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."sessions" DROP CONSTRAINT "FK_1b00136d7555148fde9992da195"`,
    );
    await queryRunner.query(`DROP INDEX "auth"."IDX_SESSIONS_DELETED_AT"`);
    await queryRunner.query(
      `DROP INDEX "auth"."UQ_SESSIONS_REFRESH_TOKEN_HASH"`,
    );
    await queryRunner.query(`DROP TABLE "auth"."sessions"`);
  }
}
