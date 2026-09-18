import { ApiPropertyOptional } from '@nestjs/swagger';

// The candidate-identity fields a resume parse can extract for a Contact —
// owned by the Contacts module since ResumeService persists them onto
// ContactEntity (see ResumeService.syncContact). Deliberately excludes
// address fields (see ResumeAddressFieldsDto in contact-addresses/dto) and
// email verification/account fields that only exist on a persisted Contact.
export class ResumeContactFieldsDto {
  @ApiPropertyOptional({ example: 'Rohan', nullable: true })
  firstName: string | null;

  @ApiPropertyOptional({ example: 'Kumar', nullable: true })
  middleName: string | null;

  @ApiPropertyOptional({ example: 'Sharma', nullable: true })
  lastName: string | null;

  @ApiPropertyOptional({ example: 'rohan.sharma@example.com', nullable: true })
  email: string | null;

  @ApiPropertyOptional({ example: '+919876543210', nullable: true })
  phone: string | null;

  @ApiPropertyOptional({ example: null, nullable: true })
  alternatePhone: string | null;

  @ApiPropertyOptional({
    example: 'https://www.linkedin.com/in/rohan-sharma',
    nullable: true,
  })
  linkedinUrl: string | null;

  @ApiPropertyOptional({ example: '1990-01-15', nullable: true })
  dob: string | null;
}
