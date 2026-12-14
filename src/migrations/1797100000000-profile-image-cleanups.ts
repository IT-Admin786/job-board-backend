import { MigrationInterface, QueryRunner } from 'typeorm';

export class ProfileImageCleanups1797100000000 implements MigrationInterface {
  name = 'ProfileImageCleanups1797100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Percent-decodes a url, so a search finds every spelling of it; the
    // text as it is when it isn't valid encoded UTF-8.
    await queryRunner.query(
      `CREATE OR REPLACE FUNCTION "auth"."try_url_decode"(value text) RETURNS text
        LANGUAGE plpgsql IMMUTABLE AS $$
      BEGIN
        RETURN coalesce((
          SELECT convert_from(string_agg(
            CASE WHEN part[1] ~ '^%[0-9A-Fa-f]{2}$'
              THEN decode(substr(part[1], 2), 'hex')
              ELSE convert_to(part[1], 'UTF8') END,
            ''::bytea ORDER BY ord), 'UTF8')
          FROM regexp_matches(value, '%[0-9A-Fa-f]{2}|[^%]+|%', 'g')
            WITH ORDINALITY AS parts(part, ord)
        ), value);
      EXCEPTION WHEN others THEN
        RETURN value;
      END
      $$`,
    );
    await queryRunner.query(
      `CREATE TYPE "auth"."profile_image_cleanups_status_enum" AS ENUM('pending', 'retained', 'deleting', 'deleted')`,
    );
    await queryRunner.query(
      `CREATE TABLE "auth"."profile_image_cleanups" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "cleanup_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "file_key" text NOT NULL, "file_url" text NOT NULL, "owner_contact_id" uuid NOT NULL, "status" "auth"."profile_image_cleanups_status_enum" NOT NULL DEFAULT 'pending', "attempts" integer NOT NULL DEFAULT '0', "next_attempt_at" TIMESTAMP NOT NULL DEFAULT now(), "last_error" text, CONSTRAINT "PK_PROFILE_IMAGE_CLEANUPS" PRIMARY KEY ("cleanup_id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_PROFILE_IMAGE_CLEANUPS_FILE_KEY" ON "auth"."profile_image_cleanups" ("file_key") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_PROFILE_IMAGE_CLEANUPS_DUE" ON "auth"."profile_image_cleanups" ("status", "next_attempt_at") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "auth"."IDX_PROFILE_IMAGE_CLEANUPS_DUE"`,
    );
    await queryRunner.query(
      `DROP INDEX "auth"."UQ_PROFILE_IMAGE_CLEANUPS_FILE_KEY"`,
    );
    await queryRunner.query(`DROP TABLE "auth"."profile_image_cleanups"`);
    await queryRunner.query(
      `DROP TYPE "auth"."profile_image_cleanups_status_enum"`,
    );
    await queryRunner.query(`DROP FUNCTION "auth"."try_url_decode"(text)`);
  }
}
