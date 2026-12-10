import { ApiProperty, OmitType } from '@nestjs/swagger';

import { ContactAddressResponseDto } from '@/auth/contact-addresses/dto';
import { ContactCertificationResponseDto } from '@/auth/contact-certifications/dto';
import { ContactDocumentResponseDto } from '@/auth/contact-documents/dto';
import { ContactEducationResponseDto } from '@/auth/contact-educations/dto';
import { ContactEmploymentHistoryResponseDto } from '@/auth/contact-employment-histories/dto';
import { ContactLanguageResponseDto } from '@/auth/contact-languages/dto';
import { SchoolResponseDto } from '@/school/schools/dto';
import { ContactResponseWithRelationsDto } from './response-contact.dto';

// The profile loads the school without its address and district.
export class CandidateProfileSchoolResponseDto extends OmitType(
  SchoolResponseDto,
  ['address', 'district'],
) {}

export class CandidateProfileResponseDto extends ContactResponseWithRelationsDto {
  @ApiProperty({ type: CandidateProfileSchoolResponseDto, nullable: true })
  school: CandidateProfileSchoolResponseDto | null;

  @ApiProperty({ type: [ContactAddressResponseDto] })
  addresses: ContactAddressResponseDto[] | null;

  @ApiProperty({ type: [ContactEducationResponseDto] })
  educations: ContactEducationResponseDto[] | null;

  @ApiProperty({ type: [ContactEmploymentHistoryResponseDto] })
  employmentHistories: ContactEmploymentHistoryResponseDto[] | null;

  @ApiProperty({ type: [ContactCertificationResponseDto] })
  certifications: ContactCertificationResponseDto[] | null;

  @ApiProperty({ type: [ContactLanguageResponseDto] })
  languages: ContactLanguageResponseDto[] | null;

  // Resumes and cover letters; file urls are not loaded (see
  // ContactDocumentEntity.fileUrl).
  @ApiProperty({ type: [ContactDocumentResponseDto] })
  documents: ContactDocumentResponseDto[] | null;
}
