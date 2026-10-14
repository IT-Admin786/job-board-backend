import { MigrationInterface, QueryRunner } from 'typeorm';

// Lets the media library hold documents (pdf, docx, xls, xlsx, pptx) and text files
// (txt, csv) alongside images and videos.
export class AddMediaDocumentTextTypes1791981898316 implements MigrationInterface {
  name = 'AddMediaDocumentTextTypes1791981898316';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "blog"."media_media_type_enum" ADD VALUE IF NOT EXISTS 'document'`,
    );
    await queryRunner.query(
      `ALTER TYPE "blog"."media_media_type_enum" ADD VALUE IF NOT EXISTS 'text'`,
    );
  }

  // Postgres can't drop enum values, so the type is recreated. Fails if any
  // document/text media still exists - delete those rows first.
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "blog"."media_media_type_enum" RENAME TO "media_media_type_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "blog"."media_media_type_enum" AS ENUM('image', 'video')`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog"."media" ALTER COLUMN "media_type" TYPE "blog"."media_media_type_enum" USING "media_type"::"text"::"blog"."media_media_type_enum"`,
    );
    await queryRunner.query(`DROP TYPE "blog"."media_media_type_enum_old"`);
  }
}
