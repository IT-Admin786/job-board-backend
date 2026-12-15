import { MigrationInterface, QueryRunner } from 'typeorm';

export class SubscriptionFeatureUuidAndIndexNames1797358259045 implements MigrationInterface {
  name = 'SubscriptionFeatureUuidAndIndexNames1797358259045';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "subscription"."IDX_CONTACT_TOKEN_HISTORY_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "subscription"."IDX_CONTACT_TOKENS_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "subscription"."IDX_FEATURES_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "subscription"."IDX_PLAN_FEATURES_DELETED_AT"`,
    );
    await queryRunner.query(`DROP INDEX "subscription"."IDX_PLANS_DELETED_AT"`);
    await queryRunner.query(
      `DROP INDEX "auth"."IDX_CONTACT_MEMBERSHIP_HISTORY_DELETED_AT"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."contact_token_history" DROP CONSTRAINT "FK_416a47eafc8c663edcab44c905e"`,
    );
    await queryRunner.query(
      `DROP INDEX "subscription"."IDX_CONTACT_TOKEN_HISTORY_FEATURE_ID"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."contact_token_history" DROP COLUMN "feature_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."contact_token_history" ADD "feature_id" uuid NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."contact_tokens" DROP CONSTRAINT "FK_1c97e954d092d2bf2f68f4f3c07"`,
    );
    await queryRunner.query(
      `DROP INDEX "subscription"."IDX_CONTACT_TOKENS_FEATURE_ID"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."contact_tokens" DROP COLUMN "feature_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."contact_tokens" ADD "feature_id" uuid NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."plan_features" DROP CONSTRAINT "FK_27e866bdf4c6f2cf5854b7d0e57"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."features" DROP CONSTRAINT "PK_d9dfbe2f2d417905e38c3b1bfae"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."features" DROP COLUMN "feature_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."features" ADD "feature_id" uuid NOT NULL DEFAULT uuid_generate_v4()`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."features" ADD CONSTRAINT "PK_d9dfbe2f2d417905e38c3b1bfae" PRIMARY KEY ("feature_id")`,
    );
    await queryRunner.query(
      `DROP INDEX "subscription"."IDX_PLAN_FEATURES_FEATURE_ID"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."plan_features" DROP COLUMN "feature_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."plan_features" ADD "feature_id" uuid NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_CONTACT_TOKEN_HISTORY_FEATURE_ID" ON "subscription"."contact_token_history"  ("feature_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_SUBSCRIPTION_CONTACT_TOKEN_HISTORY_DELETED_AT" ON "subscription"."contact_token_history"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_CONTACT_TOKENS_FEATURE_ID" ON "subscription"."contact_tokens"  ("feature_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_SUBSCRIPTION_CONTACT_TOKENS_DELETED_AT" ON "subscription"."contact_tokens"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_SUBSCRIPTION_FEATURES_DELETED_AT" ON "subscription"."features"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_PLAN_FEATURES_FEATURE_ID" ON "subscription"."plan_features"  ("feature_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_SUBSCRIPTION_PLAN_FEATURES_DELETED_AT" ON "subscription"."plan_features"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_SUBSCRIPTION_PLANS_DELETED_AT" ON "subscription"."plans"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_AUTH_CONTACT_MEMBERSHIP_HISTORY_DELETED_AT" ON "auth"."contact_membership_history"  ("deleted_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."contact_token_history" ADD CONSTRAINT "FK_416a47eafc8c663edcab44c905e" FOREIGN KEY ("feature_id") REFERENCES "subscription"."features"("feature_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."contact_tokens" ADD CONSTRAINT "FK_1c97e954d092d2bf2f68f4f3c07" FOREIGN KEY ("feature_id") REFERENCES "subscription"."features"("feature_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."plan_features" ADD CONSTRAINT "FK_27e866bdf4c6f2cf5854b7d0e57" FOREIGN KEY ("feature_id") REFERENCES "subscription"."features"("feature_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "subscription"."plan_features" DROP CONSTRAINT "FK_27e866bdf4c6f2cf5854b7d0e57"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."contact_tokens" DROP CONSTRAINT "FK_1c97e954d092d2bf2f68f4f3c07"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."contact_token_history" DROP CONSTRAINT "FK_416a47eafc8c663edcab44c905e"`,
    );
    await queryRunner.query(
      `DROP INDEX "auth"."IDX_AUTH_CONTACT_MEMBERSHIP_HISTORY_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "subscription"."IDX_SUBSCRIPTION_PLANS_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "subscription"."IDX_SUBSCRIPTION_PLAN_FEATURES_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "subscription"."IDX_PLAN_FEATURES_FEATURE_ID"`,
    );
    await queryRunner.query(
      `DROP INDEX "subscription"."IDX_SUBSCRIPTION_FEATURES_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "subscription"."IDX_SUBSCRIPTION_CONTACT_TOKENS_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "subscription"."IDX_CONTACT_TOKENS_FEATURE_ID"`,
    );
    await queryRunner.query(
      `DROP INDEX "subscription"."IDX_SUBSCRIPTION_CONTACT_TOKEN_HISTORY_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "subscription"."IDX_CONTACT_TOKEN_HISTORY_FEATURE_ID"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."plan_features" DROP COLUMN "feature_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."plan_features" ADD "feature_id" smallint NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_PLAN_FEATURES_FEATURE_ID" ON "subscription"."plan_features" USING btree ("feature_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."features" DROP CONSTRAINT "PK_d9dfbe2f2d417905e38c3b1bfae"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."features" DROP COLUMN "feature_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."features" ADD "feature_id" SMALLSERIAL NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."features" ADD CONSTRAINT "PK_d9dfbe2f2d417905e38c3b1bfae" PRIMARY KEY ("feature_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."plan_features" ADD CONSTRAINT "FK_27e866bdf4c6f2cf5854b7d0e57" FOREIGN KEY ("feature_id") REFERENCES "subscription"."features"("feature_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."contact_tokens" DROP COLUMN "feature_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."contact_tokens" ADD "feature_id" smallint NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_CONTACT_TOKENS_FEATURE_ID" ON "subscription"."contact_tokens" USING btree ("feature_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."contact_tokens" ADD CONSTRAINT "FK_1c97e954d092d2bf2f68f4f3c07" FOREIGN KEY ("feature_id") REFERENCES "subscription"."features"("feature_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."contact_token_history" DROP COLUMN "feature_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."contact_token_history" ADD "feature_id" smallint NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_CONTACT_TOKEN_HISTORY_FEATURE_ID" ON "subscription"."contact_token_history" USING btree ("feature_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."contact_token_history" ADD CONSTRAINT "FK_416a47eafc8c663edcab44c905e" FOREIGN KEY ("feature_id") REFERENCES "subscription"."features"("feature_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_CONTACT_MEMBERSHIP_HISTORY_DELETED_AT" ON "auth"."contact_membership_history" USING btree ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_PLANS_DELETED_AT" ON "subscription"."plans" USING btree ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_PLAN_FEATURES_DELETED_AT" ON "subscription"."plan_features" USING btree ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_FEATURES_DELETED_AT" ON "subscription"."features" USING btree ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_CONTACT_TOKENS_DELETED_AT" ON "subscription"."contact_tokens" USING btree ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_CONTACT_TOKEN_HISTORY_DELETED_AT" ON "subscription"."contact_token_history" USING btree ("deleted_at") `,
    );
  }
}
