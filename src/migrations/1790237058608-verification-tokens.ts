import { MigrationInterface, QueryRunner } from 'typeorm';

export class VerificationTokens1790237058608 implements MigrationInterface {
  name = 'VerificationTokens1790237058608';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "auth"."verification_tokens_purpose_enum" AS ENUM('email_verification', 'mobile_verification', 'password_reset')`,
    );
    await queryRunner.query(
      `CREATE TABLE "auth"."verification_tokens" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "verification_token_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "contact_id" uuid NOT NULL, "token_hash" character varying(255) NOT NULL, "purpose" "auth"."verification_tokens_purpose_enum" NOT NULL, "used_at" TIMESTAMP, CONSTRAINT "PK_2680b149c15a1cb7eee6c510151" PRIMARY KEY ("verification_token_id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_VERIFICATION_TOKENS_TOKEN_HASH" ON "auth"."verification_tokens"  ("token_hash") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_VERIFICATION_TOKENS_DELETED_AT" ON "auth"."verification_tokens"  ("deleted_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."verification_tokens" ADD CONSTRAINT "FK_19e818f468e7fb480340b02d43f" FOREIGN KEY ("contact_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."verification_tokens" DROP CONSTRAINT "FK_19e818f468e7fb480340b02d43f"`,
    );
    await queryRunner.query(
      `DROP INDEX "auth"."IDX_VERIFICATION_TOKENS_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "auth"."UQ_VERIFICATION_TOKENS_TOKEN_HASH"`,
    );
    await queryRunner.query(`DROP TABLE "auth"."verification_tokens"`);
    await queryRunner.query(
      `DROP TYPE "auth"."verification_tokens_purpose_enum"`,
    );
  }
}
