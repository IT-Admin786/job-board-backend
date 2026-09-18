import { MigrationInterface, QueryRunner } from 'typeorm';

export class ContactsApplicantNullableFields1789555000000 implements MigrationInterface {
  name = 'ContactsApplicantNullableFields1789555000000';

  // Enables creating a Contact for a resume applicant who has no login
  // credentials and no phone number, without fabricating either value:
  //
  // - password_hash: a resume applicant never supplies a password. Any
  //   future authentication implementation MUST treat password_hash IS NULL
  //   as "cannot authenticate" and reject it before attempting any password
  //   comparison — never treat null as "no password required". There is no
  //   login flow in this codebase today (verified), so nothing currently
  //   reads this column back for verification.
  // - mobile: a resume may have no phone number. mobile also carries a
  //   partial UNIQUE index (UQ_ACTIVE_USER_MOBILE, WHERE deleted_at IS
  //   NULL) — an empty-string placeholder would collide across every
  //   phone-less applicant, so NULL (which Postgres treats as distinct in
  //   unique indexes) is the only non-fabricated option.
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ALTER COLUMN "password_hash" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ALTER COLUMN "mobile" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Guarded rather than blindly restoring NOT NULL: if any applicant
    // contacts were created in the meantime, a plain SET NOT NULL would
    // fail anyway — surface that explicitly instead of a confusing DB error.
    const [{ count: nullPasswordCount }] = (await queryRunner.query(
      `SELECT count(*) FROM "auth"."contacts" WHERE "password_hash" IS NULL`,
    )) as [{ count: string }];
    const [{ count: nullMobileCount }] = (await queryRunner.query(
      `SELECT count(*) FROM "auth"."contacts" WHERE "mobile" IS NULL`,
    )) as [{ count: string }];

    if (Number(nullPasswordCount) > 0 || Number(nullMobileCount) > 0) {
      throw new Error(
        `Cannot restore NOT NULL on auth.contacts.password_hash/mobile: ` +
          `${nullPasswordCount} row(s) have no password_hash and ${nullMobileCount} row(s) have no mobile ` +
          `(e.g. applicant contacts created via resume upload). Resolve those rows first.`,
      );
    }

    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ALTER COLUMN "mobile" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contacts" ALTER COLUMN "password_hash" SET NOT NULL`,
    );
  }
}
