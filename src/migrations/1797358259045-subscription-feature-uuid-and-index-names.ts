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

// deleted_at index renames: [schema, table, old name, new name].
const DELETED_AT_INDEXES = [
  [
    'subscription',
    'contact_token_history',
    'IDX_CONTACT_TOKEN_HISTORY_DELETED_AT',
    'IDX_SUBSCRIPTION_CONTACT_TOKEN_HISTORY_DELETED_AT',
  ],
  [
    'subscription',
    'contact_tokens',
    'IDX_CONTACT_TOKENS_DELETED_AT',
    'IDX_SUBSCRIPTION_CONTACT_TOKENS_DELETED_AT',
  ],
  [
    'subscription',
    'features',
    'IDX_FEATURES_DELETED_AT',
    'IDX_SUBSCRIPTION_FEATURES_DELETED_AT',
  ],
  [
    'subscription',
    'plan_features',
    'IDX_PLAN_FEATURES_DELETED_AT',
    'IDX_SUBSCRIPTION_PLAN_FEATURES_DELETED_AT',
  ],
  [
    'subscription',
    'plans',
    'IDX_PLANS_DELETED_AT',
    'IDX_SUBSCRIPTION_PLANS_DELETED_AT',
  ],
  [
    'auth',
    'contact_membership_history',
    'IDX_CONTACT_MEMBERSHIP_HISTORY_DELETED_AT',
    'IDX_AUTH_CONTACT_MEMBERSHIP_HISTORY_DELETED_AT',
  ],
] as const;

const FEATURES_PK = 'PK_d9dfbe2f2d417905e38c3b1bfae';
const FEATURES_SEQUENCE = '"subscription"."features_feature_id_seq"';
// Each feature's uuid with the smallint id it had before this migration, so
// down() restores the original ids. Features created after up() have no row
// here and get new ids from the restored sequence in down().
const LEGACY_MAP = '"subscription"."feature_id_legacy_map"';

// Changes subscription.features.feature_id from smallint to uuid, keeping
// every feature link: ids are converted in place through a join on the old
// id, never dropped and re-added empty. Also renames the deleted_at indexes
// to IDX_{SCHEMA}_{TABLE}_DELETED_AT.
export class SubscriptionFeatureUuidAndIndexNames1797358259045 implements MigrationInterface {
  name = 'SubscriptionFeatureUuidAndIndexNames1797358259045';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const [schema, , oldName] of DELETED_AT_INDEXES) {
      await queryRunner.query(`DROP INDEX "${schema}"."${oldName}"`);
    }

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

    for (const [schema, table, , newName] of DELETED_AT_INDEXES) {
      await queryRunner.query(
        `CREATE INDEX "${newName}" ON "${schema}"."${table}" ("deleted_at") `,
      );
    }

    for (const { table, foreignKey } of FEATURE_CHILDREN) {
      await queryRunner.query(
        `ALTER TABLE "subscription"."${table}" ADD CONSTRAINT "${foreignKey}" FOREIGN KEY ("feature_id") REFERENCES "subscription"."features"("feature_id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const { table, foreignKey } of [...FEATURE_CHILDREN].reverse()) {
      await queryRunner.query(
        `ALTER TABLE "subscription"."${table}" DROP CONSTRAINT "${foreignKey}"`,
      );
    }

    for (const [schema, , , newName] of [...DELETED_AT_INDEXES].reverse()) {
      await queryRunner.query(`DROP INDEX "${schema}"."${newName}"`);
    }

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
      `UPDATE "subscription"."features" AS feature SET "legacy_feature_id" = numbered."legacy_feature_id" FROM (SELECT "feature_id", (SELECT COALESCE(MAX("legacy_feature_id"), 0) FROM ${LEGACY_MAP}) + ROW_NUMBER() OVER (ORDER BY "created_at", "feature_id") AS "legacy_feature_id" FROM "subscription"."features" WHERE "legacy_feature_id" IS NULL) AS numbered WHERE numbered."feature_id" = feature."feature_id"`,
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

    // Recreate the SMALLSERIAL sequence, continuing after the highest id.
    await queryRunner.query(
      `CREATE SEQUENCE ${FEATURES_SEQUENCE} AS smallint OWNED BY "subscription"."features"."feature_id"`,
    );
    await queryRunner.query(
      `SELECT setval('${FEATURES_SEQUENCE}', COALESCE(MAX("feature_id"), 1), MAX("feature_id") IS NOT NULL) FROM "subscription"."features"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription"."features" ALTER COLUMN "feature_id" SET DEFAULT nextval('${FEATURES_SEQUENCE}')`,
    );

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

    for (const [schema, table, oldName] of [...DELETED_AT_INDEXES].reverse()) {
      await queryRunner.query(
        `CREATE INDEX "${oldName}" ON "${schema}"."${table}" ("deleted_at") `,
      );
    }
  }
}
