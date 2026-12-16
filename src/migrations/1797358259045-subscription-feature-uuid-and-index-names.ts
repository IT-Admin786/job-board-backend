import { MigrationInterface, QueryRunner } from 'typeorm';

// Child tables whose feature_id references subscription.features, with the
// foreign key and index on that column.
const FEATURE_CHILDREN = [
  {
    table: 'contact_token_history',
    foreignKey: 'FK_416a47eafc8c663edcab44c905e',
    index: 'IDX_CONTACT_TOKEN_HISTORY_FEATURE_ID',
  },
  {
    table: 'contact_tokens',
    foreignKey: 'FK_1c97e954d092d2bf2f68f4f3c07',
    index: 'IDX_CONTACT_TOKENS_FEATURE_ID',
  },
  {
    table: 'plan_features',
    foreignKey: 'FK_27e866bdf4c6f2cf5854b7d0e57',
    index: 'IDX_PLAN_FEATURES_FEATURE_ID',
  },
] as const;

const FEATURES_PK = 'PK_d9dfbe2f2d417905e38c3b1bfae';
const FEATURES_SEQUENCE = '"subscription"."features_feature_id_seq"';
// Each feature's uuid with the smallint id it had before this migration, so
// down() restores the original ids. Features created after up() have no row
// here and get new ids from the restored sequence in down().
const LEGACY_MAP = '"subscription"."feature_id_legacy_map"';
// The smallint sequence's position when up() dropped it, so down() neither
// rewinds it nor reuses the ids of hard-deleted features.
const LEGACY_SEQUENCE = '"subscription"."feature_id_legacy_sequence"';
const SMALLINT_MAX = 32767;

// Changes subscription.features.feature_id from smallint to uuid, keeping
// every feature link: ids are converted in place through a join on the old
// id, never dropped and re-added empty. Also renames the deleted_at indexes
// to IDX_{SCHEMA}_{TABLE}_DELETED_AT.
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

    for (const { table, foreignKey, index } of FEATURE_CHILDREN) {
      await queryRunner.query(
        `ALTER TABLE "subscription"."${table}" DROP CONSTRAINT "${foreignKey}"`,
      );
      await queryRunner.query(`DROP INDEX "subscription"."${index}"`);
    }

    // Give every feature its uuid, and record the old id it replaces.
    await queryRunner.query(
      `ALTER TABLE "subscription"."features" ADD "feature_uuid" uuid NOT NULL DEFAULT uuid_generate_v4()`,
    );
    await queryRunner.query(
      `CREATE TABLE ${LEGACY_MAP} ("feature_id" uuid NOT NULL, "legacy_feature_id" smallint NOT NULL, CONSTRAINT "PK_FEATURE_ID_LEGACY_MAP" PRIMARY KEY ("feature_id"), CONSTRAINT "UQ_FEATURE_ID_LEGACY_MAP_LEGACY_FEATURE_ID" UNIQUE ("legacy_feature_id"))`,
    );
    await queryRunner.query(
      `INSERT INTO ${LEGACY_MAP} ("feature_id", "legacy_feature_id") SELECT "feature_uuid", "feature_id" FROM "subscription"."features"`,
    );
    await queryRunner.query(
      `CREATE TABLE ${LEGACY_SEQUENCE} ("last_value" smallint NOT NULL, "is_called" boolean NOT NULL)`,
    );
    await queryRunner.query(
      `INSERT INTO ${LEGACY_SEQUENCE} ("last_value", "is_called") SELECT "last_value", "is_called" FROM ${FEATURES_SEQUENCE}`,
    );

    // Point each child row at its feature's uuid, then swap the columns.
    for (const { table } of FEATURE_CHILDREN) {
      await queryRunner.query(
        `ALTER TABLE "subscription"."${table}" ADD "feature_uuid" uuid`,
      );
      await queryRunner.query(
        `UPDATE "subscription"."${table}" AS child SET "feature_uuid" = feature."feature_uuid" FROM "subscription"."features" AS feature WHERE feature."feature_id" = child."feature_id"`,
      );
      await queryRunner.query(
        `ALTER TABLE "subscription"."${table}" ALTER COLUMN "feature_uuid" SET NOT NULL`,
      );
      await queryRunner.query(
        `ALTER TABLE "subscription"."${table}" DROP COLUMN "feature_id"`,
      );
      await queryRunner.query(
        `ALTER TABLE "subscription"."${table}" RENAME COLUMN "feature_uuid" TO "feature_id"`,
      );
    }

    // Dropping the smallint column also drops the sequence it owns.
    await queryRunner.query(
      `ALTER TABLE "subscription"."features" DROP CONSTRAINT "${FEATURES_PK}"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."features" DROP COLUMN "feature_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."features" RENAME COLUMN "feature_uuid" TO "feature_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."features" ADD CONSTRAINT "${FEATURES_PK}" PRIMARY KEY ("feature_id")`,
    );

    for (const { table, index } of FEATURE_CHILDREN) {
      await queryRunner.query(
        `CREATE INDEX "${index}" ON "subscription"."${table}" ("feature_id") `,
      );
    }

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

    for (const { table, foreignKey } of FEATURE_CHILDREN) {
      await queryRunner.query(
        `ALTER TABLE "subscription"."${table}" ADD CONSTRAINT "${foreignKey}" FOREIGN KEY ("feature_id") REFERENCES "subscription"."features"("feature_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Features added after up() get ids after every original id and every id
    // the old sequence handed out. Checked before anything changes, so a
    // rollback that can't fit them in a smallint leaves the schema as is.
    const [{ lastUsedId, unmappedFeatures }] = (await queryRunner.query(
      `SELECT GREATEST((SELECT COALESCE(MAX("legacy_feature_id"), 0) FROM ${LEGACY_MAP}), (SELECT CASE WHEN "is_called" THEN "last_value" ELSE "last_value" - 1 END FROM ${LEGACY_SEQUENCE})) AS "lastUsedId", (SELECT COUNT(*) FROM "subscription"."features" AS feature WHERE NOT EXISTS (SELECT 1 FROM ${LEGACY_MAP} AS map WHERE map."feature_id" = feature."feature_id")) AS "unmappedFeatures"`,
    )) as { lastUsedId: number; unmappedFeatures: string }[];

    if (Number(lastUsedId) + Number(unmappedFeatures) > SMALLINT_MAX) {
      throw new Error(
        `Cannot roll back subscription.features.feature_id to smallint: ${unmappedFeatures} feature(s) created after the uuid migration need ids after ${lastUsedId}, past the smallint maximum of ${SMALLINT_MAX}.`,
      );
    }

    for (const { table, foreignKey } of [...FEATURE_CHILDREN].reverse()) {
      await queryRunner.query(
        `ALTER TABLE "subscription"."${table}" DROP CONSTRAINT "${foreignKey}"`,
      );
    }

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

    for (const { index } of [...FEATURE_CHILDREN].reverse()) {
      await queryRunner.query(`DROP INDEX "subscription"."${index}"`);
    }

    // Restore each feature's original id from the map. Features added after
    // up() get the next ids after every original one, in creation order.
    await queryRunner.query(
      `ALTER TABLE "subscription"."features" ADD "legacy_feature_id" smallint`,
    );
    await queryRunner.query(
      `UPDATE "subscription"."features" AS feature SET "legacy_feature_id" = map."legacy_feature_id" FROM ${LEGACY_MAP} AS map WHERE map."feature_id" = feature."feature_id"`,
    );
    await queryRunner.query(
      `UPDATE "subscription"."features" AS feature SET "legacy_feature_id" = numbered."legacy_feature_id" FROM (SELECT "feature_id", $1::smallint + ROW_NUMBER() OVER (ORDER BY "created_at", "feature_id") AS "legacy_feature_id" FROM "subscription"."features" WHERE "legacy_feature_id" IS NULL) AS numbered WHERE numbered."feature_id" = feature."feature_id"`,
      [lastUsedId],
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."features" ALTER COLUMN "legacy_feature_id" SET NOT NULL`,
    );

    // Point each child row at its feature's restored id, then swap back.
    for (const { table } of [...FEATURE_CHILDREN].reverse()) {
      await queryRunner.query(
        `ALTER TABLE "subscription"."${table}" ADD "legacy_feature_id" smallint`,
      );
      await queryRunner.query(
        `UPDATE "subscription"."${table}" AS child SET "legacy_feature_id" = feature."legacy_feature_id" FROM "subscription"."features" AS feature WHERE feature."feature_id" = child."feature_id"`,
      );
      await queryRunner.query(
        `ALTER TABLE "subscription"."${table}" ALTER COLUMN "legacy_feature_id" SET NOT NULL`,
      );
      await queryRunner.query(
        `ALTER TABLE "subscription"."${table}" DROP COLUMN "feature_id"`,
      );
      await queryRunner.query(
        `ALTER TABLE "subscription"."${table}" RENAME COLUMN "legacy_feature_id" TO "feature_id"`,
      );
    }

    await queryRunner.query(
      `ALTER TABLE "subscription"."features" DROP CONSTRAINT "${FEATURES_PK}"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."features" DROP COLUMN "feature_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."features" RENAME COLUMN "legacy_feature_id" TO "feature_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."features" ADD CONSTRAINT "${FEATURES_PK}" PRIMARY KEY ("feature_id")`,
    );

    // Recreate the SMALLSERIAL sequence where up() left it, or after the
    // highest id when rollback assigned that id or higher ones (an unused
    // saved value can be the id rollback just gave a new feature).
    await queryRunner.query(
      `CREATE SEQUENCE ${FEATURES_SEQUENCE} AS smallint OWNED BY "subscription"."features"."feature_id"`,
    );
    await queryRunner.query(
      `SELECT CASE WHEN feature."max_id" >= saved."last_value" THEN setval('${FEATURES_SEQUENCE}', feature."max_id", true) ELSE setval('${FEATURES_SEQUENCE}', saved."last_value", saved."is_called") END FROM ${LEGACY_SEQUENCE} AS saved, (SELECT MAX("feature_id") AS "max_id" FROM "subscription"."features") AS feature`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."features" ALTER COLUMN "feature_id" SET DEFAULT nextval('${FEATURES_SEQUENCE}')`,
    );

    await queryRunner.query(`DROP TABLE ${LEGACY_SEQUENCE}`);
    await queryRunner.query(`DROP TABLE ${LEGACY_MAP}`);

    for (const { table, index } of [...FEATURE_CHILDREN].reverse()) {
      await queryRunner.query(
        `CREATE INDEX "${index}" ON "subscription"."${table}" ("feature_id") `,
      );
    }

    for (const { table, foreignKey } of [...FEATURE_CHILDREN].reverse()) {
      await queryRunner.query(
        `ALTER TABLE "subscription"."${table}" ADD CONSTRAINT "${foreignKey}" FOREIGN KEY ("feature_id") REFERENCES "subscription"."features"("feature_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
      );
    }

    await queryRunner.query(
      `CREATE INDEX "IDX_CONTACT_MEMBERSHIP_HISTORY_DELETED_AT" ON "auth"."contact_membership_history"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_PLANS_DELETED_AT" ON "subscription"."plans"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_PLAN_FEATURES_DELETED_AT" ON "subscription"."plan_features"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_FEATURES_DELETED_AT" ON "subscription"."features"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_CONTACT_TOKENS_DELETED_AT" ON "subscription"."contact_tokens"  ("deleted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_CONTACT_TOKEN_HISTORY_DELETED_AT" ON "subscription"."contact_token_history"  ("deleted_at") `,
    );
  }
}
