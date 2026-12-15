import { MigrationInterface, QueryRunner } from 'typeorm';

export class SubscriptionDeletedAtIndexNames1797352219457 implements MigrationInterface {
  name = 'SubscriptionDeletedAtIndexNames1797352219457';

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
      `CREATE INDEX "IDX_SUBSCRIPTION_CONTACT_TOKEN_HISTORY_DELETED_AT" ON "subscription"."contact_token_history"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_SUBSCRIPTION_CONTACT_TOKENS_DELETED_AT" ON "subscription"."contact_tokens"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_SUBSCRIPTION_FEATURES_DELETED_AT" ON "subscription"."features"  ("deleted_at") `,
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
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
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
      `DROP INDEX "subscription"."IDX_SUBSCRIPTION_FEATURES_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "subscription"."IDX_SUBSCRIPTION_CONTACT_TOKENS_DELETED_AT"`,
    );
    await queryRunner.query(
      `DROP INDEX "subscription"."IDX_SUBSCRIPTION_CONTACT_TOKEN_HISTORY_DELETED_AT"`,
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
