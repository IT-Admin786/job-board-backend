import { ApiPropertyOptional } from '@nestjs/swagger';

// The free-text location fields a resume parse can extract. Owned by the
// contact-addresses module — not Contacts — since this data belongs on a
// ContactAddressEntity, never duplicated back onto ContactEntity. Excludes
// country_code/state_code/zip_code/label: Affinda's free-text output can't
// reliably supply the curated values ContactAddressEntity's other fields
// expect.
export class ResumeAddressFieldsDto {
  @ApiPropertyOptional({ example: 'Mumbai', nullable: true })
  city: string | null;

  @ApiPropertyOptional({ example: 'Maharashtra', nullable: true })
  state: string | null;

  @ApiPropertyOptional({ example: 'India', nullable: true })
  country: string | null;

  @ApiPropertyOptional({ example: '400001', nullable: true })
  postalCode: string | null;
}
