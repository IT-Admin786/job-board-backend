import { MigrationInterface, QueryRunner } from 'typeorm';

export class SubscriptionTables1797349244929 implements MigrationInterface {
  name = 'SubscriptionTables1797349244929';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "subscription"."contact_token_history" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "contact_token_history_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "contact_id" uuid NOT NULL, "feature_id" smallint NOT NULL, "credited_at" TIMESTAMP NOT NULL, "used_at" TIMESTAMP, "expired_at" TIMESTAMP, CONSTRAINT "PK_efed1ebf284a11639f28476427c" PRIMARY KEY ("contact_token_history_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_CONTACT_TOKEN_HISTORY_FEATURE_ID" ON "subscription"."contact_token_history"  ("feature_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_CONTACT_TOKEN_HISTORY_CONTACT_ID" ON "subscription"."contact_token_history"  ("contact_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_CONTACT_TOKEN_HISTORY_DELETED_AT" ON "subscription"."contact_token_history"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "subscription"."contact_tokens" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "contact_token_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "contact_id" uuid NOT NULL, "feature_id" smallint NOT NULL, "is_available" boolean NOT NULL DEFAULT true, "credited_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_23f71b3ffd48b62a4073d1bc7a0" PRIMARY KEY ("contact_token_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_CONTACT_TOKENS_FEATURE_ID" ON "subscription"."contact_tokens"  ("feature_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_CONTACT_TOKENS_CONTACT_ID" ON "subscription"."contact_tokens"  ("contact_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_CONTACT_TOKENS_DELETED_AT" ON "subscription"."contact_tokens"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE TYPE "subscription"."features_type_enum" AS ENUM('token', 'non-token')`,
    );
    await queryRunner.query(
      `CREATE TABLE "subscription"."features" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "feature_id" SMALLSERIAL NOT NULL, "feature_name" character varying(255) NOT NULL, "feature_description" character varying(500), "type" "subscription"."features_type_enum" NOT NULL, CONSTRAINT "PK_d9dfbe2f2d417905e38c3b1bfae" PRIMARY KEY ("feature_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_FEATURES_DELETED_AT" ON "subscription"."features"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "subscription"."plan_features" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "plan_feature_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "plan_id" uuid NOT NULL, "feature_id" smallint NOT NULL, "limit" integer, CONSTRAINT "PK_5f1fe5a2dd145c6d5f64acf022f" PRIMARY KEY ("plan_feature_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_PLAN_FEATURES_FEATURE_ID" ON "subscription"."plan_features"  ("feature_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_PLAN_FEATURES_PLAN_ID" ON "subscription"."plan_features"  ("plan_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_PLAN_FEATURES_DELETED_AT" ON "subscription"."plan_features"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "subscription"."plans" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "plan_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(255) NOT NULL, "description" text, "monthly_price" double precision NOT NULL, "yearly_discount_percentage" integer NOT NULL DEFAULT '0', "deactivated_at" TIMESTAMP, "sort_order" integer NOT NULL DEFAULT '0', CONSTRAINT "PK_084714de33798c5b96f12725f7e" PRIMARY KEY ("plan_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_PLANS_DELETED_AT" ON "subscription"."plans"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "auth"."contact_membership_history" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "contact_membership_history_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "contact_id" uuid NOT NULL, "plan_id" uuid NOT NULL, "started_at" TIMESTAMP NOT NULL, "expired_at" TIMESTAMP, CONSTRAINT "PK_d5efb397dd92e32847be39c4078" PRIMARY KEY ("contact_membership_history_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_CONTACT_MEMBERSHIP_HISTORY_PLAN_ID" ON "auth"."contact_membership_history"  ("plan_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_CONTACT_MEMBERSHIP_HISTORY_CONTACT_ID" ON "auth"."contact_membership_history"  ("contact_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_CONTACT_MEMBERSHIP_HISTORY_DELETED_AT" ON "auth"."contact_membership_history"  ("deleted_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."contact_token_history" ADD CONSTRAINT "FK_f690991d7c139c4762459ad7ffa" FOREIGN KEY ("contact_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."contact_token_history" ADD CONSTRAINT "FK_416a47eafc8c663edcab44c905e" FOREIGN KEY ("feature_id") REFERENCES "subscription"."features"("feature_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."contact_tokens" ADD CONSTRAINT "FK_b70420d98d4bb5a6e14c90a3dbf" FOREIGN KEY ("contact_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."contact_tokens" ADD CONSTRAINT "FK_1c97e954d092d2bf2f68f4f3c07" FOREIGN KEY ("feature_id") REFERENCES "subscription"."features"("feature_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."plan_features" ADD CONSTRAINT "FK_b51952483b18fa15334d714a838" FOREIGN KEY ("plan_id") REFERENCES "subscription"."plans"("plan_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."plan_features" ADD CONSTRAINT "FK_27e866bdf4c6f2cf5854b7d0e57" FOREIGN KEY ("feature_id") REFERENCES "subscription"."features"("feature_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_membership_history" ADD CONSTRAINT "FK_2dd83816dfd5f692166d6923aff" FOREIGN KEY ("contact_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_membership_history" ADD CONSTRAINT "FK_32ec3acfa62e78ca7969f6f1292" FOREIGN KEY ("plan_id") REFERENCES "subscription"."plans"("plan_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_membership_history" DROP CONSTRAINT "FK_32ec3acfa62e78ca7969f6f1292"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_membership_history" DROP CONSTRAINT "FK_2dd83816dfd5f692166d6923aff"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."plan_features" DROP CONSTRAINT "FK_27e866bdf4c6f2cf5854b7d0e57"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."plan_features" DROP CONSTRAINT "FK_b51952483b18fa15334d714a838"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."contact_tokens" DROP CONSTRAINT "FK_1c97e954d092d2bf2f68f4f3c07"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."contact_tokens" DROP CONSTRAINT "FK_b70420d98d4bb5a6e14c90a3dbf"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."contact_token_history" DROP CONSTRAINT "FK_416a47eafc8c663edcab44c905e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."contact_token_history" DROP CONSTRAINT "FK_f690991d7c139c4762459ad7ffa"`,
    );
    await queryRunner.query(
      `DROP INDEX "auth"."IDX_CONTACT_MEMBERSHIP_HISTORY_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "auth"."IDX_CONTACT_MEMBERSHIP_HISTORY_CONTACT_ID"`,
    );
    await queryRunner.query(
      `DROP INDEX "auth"."IDX_CONTACT_MEMBERSHIP_HISTORY_PLAN_ID"`,
    );
    await queryRunner.query(`DROP TABLE "auth"."contact_membership_history"`);
    await queryRunner.query(`DROP INDEX "subscription"."IDX_PLANS_DELETED_AT"`);
    await queryRunner.query(`DROP TABLE "subscription"."plans"`);
    await queryRunner.query(
      `DROP INDEX "subscription"."IDX_PLAN_FEATURES_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "subscription"."IDX_PLAN_FEATURES_PLAN_ID"`,
    );
    await queryRunner.query(
      `DROP INDEX "subscription"."IDX_PLAN_FEATURES_FEATURE_ID"`,
    );
    await queryRunner.query(`DROP TABLE "subscription"."plan_features"`);
    await queryRunner.query(
      `DROP INDEX "subscription"."IDX_FEATURES_DELETED_AT"`,
    );
    await queryRunner.query(`DROP TABLE "subscription"."features"`);
    await queryRunner.query(`DROP TYPE "subscription"."features_type_enum"`);
    await queryRunner.query(
      `DROP INDEX "subscription"."IDX_CONTACT_TOKENS_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "subscription"."IDX_CONTACT_TOKENS_CONTACT_ID"`,
    );
    await queryRunner.query(
      `DROP INDEX "subscription"."IDX_CONTACT_TOKENS_FEATURE_ID"`,
    );
    await queryRunner.query(`DROP TABLE "subscription"."contact_tokens"`);
    await queryRunner.query(
      `DROP INDEX "subscription"."IDX_CONTACT_TOKEN_HISTORY_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "subscription"."IDX_CONTACT_TOKEN_HISTORY_CONTACT_ID"`,
    );
    await queryRunner.query(
      `DROP INDEX "subscription"."IDX_CONTACT_TOKEN_HISTORY_FEATURE_ID"`,
    );
    await queryRunner.query(
      `DROP TABLE "subscription"."contact_token_history"`,
    );
  }
}
