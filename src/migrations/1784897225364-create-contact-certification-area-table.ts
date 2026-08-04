import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateContactCertificationAreaTable1784897225364 implements MigrationInterface {
  name = 'CreateContactCertificationAreaTable1784897225364';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "auth"."contact_certifications_certification_state_enum" AS ENUM('pursuing', 'completed')`,
    );
    await queryRunner.query(
      `CREATE TABLE "auth"."contact_certifications" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP DEFAULT now(), "deleted_at" TIMESTAMP, "certification_area" character varying(255) NOT NULL, "certification_area_id" uuid NOT NULL, "certification_area_type" character varying(255) NOT NULL, "certification_area_type_id" uuid NOT NULL, "grade_level" character varying(255) NOT NULL, "expiration_date" date NOT NULL, "certification_state" "auth"."contact_certifications_certification_state_enum" NOT NULL DEFAULT 'completed', "contact_certification_id" uuid NOT NULL DEFAULT uuid_generate_v4(), "contact_id" uuid NOT NULL, CONSTRAINT "PK_d44d48edaff306a1620c60e5efa" PRIMARY KEY ("contact_certification_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_CONTACT_CERTIFICATIONS_DELETED_AT" ON "auth"."contact_certifications"  ("deleted_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" ADD CONSTRAINT "FK_8af82301a581bbbf5df75be5e04" FOREIGN KEY ("contact_id") REFERENCES "auth"."contacts"("contact_id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" ADD CONSTRAINT "FK_855c72e162b979a099fd01e9323" FOREIGN KEY ("certification_area_id") REFERENCES "common"."certification_areas"("certification_area_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" ADD CONSTRAINT "FK_3d63490e029a93aa11abdc4eff6" FOREIGN KEY ("certification_area_type_id") REFERENCES "common"."certification_area_types"("certification_area_type_id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" DROP CONSTRAINT "FK_3d63490e029a93aa11abdc4eff6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" DROP CONSTRAINT "FK_855c72e162b979a099fd01e9323"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auth"."contact_certifications" DROP CONSTRAINT "FK_8af82301a581bbbf5df75be5e04"`,
    );
    await queryRunner.query(
      `DROP INDEX "auth"."IDX_CONTACT_CERTIFICATIONS_DELETED_AT"`,
    );
    await queryRunner.query(`DROP TABLE "auth"."contact_certifications"`);
    await queryRunner.query(
      `DROP TYPE "auth"."contact_certifications_certification_state_enum"`,
    );
  }
}
