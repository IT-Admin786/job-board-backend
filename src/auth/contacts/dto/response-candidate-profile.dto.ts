import { ApiProperty } from '@nestjs/swagger';

import { ContactAddressResponseDto } from '@/auth/contact-addresses/dto';
import { ContactCertificationResponseDto } from '@/auth/contact-certifications/dto';
import { ContactDocumentResponseDto } from '@/auth/contact-documents/dto';
import { ContactEducationResponseDto } from '@/auth/contact-educations/dto';
import { ContactEmploymentHistoryResponseDto } from '@/auth/contact-employment-histories/dto';
import { ContactLanguageResponseDto } from '@/auth/contact-languages/dto';
import { ContactReferenceResponseDto } from '@/auth/contact-references/dto';
import { NumberField, StringArrayField } from '@/shared/decorators';
import { CandidateProfileSectionEnum } from '@/shared/types';
import { ContactResponseWithRelationsDto } from './response-contact.dto';

export class CandidateProfileCompletionResponseDto {
  @NumberField({ example: 67 })
  percentage: number;

  @StringArrayField({
    example: [
      CandidateProfileSectionEnum.CONTACT_INFORMATION,
      CandidateProfileSectionEnum.RESUME,
    ],
    enum: CandidateProfileSectionEnum,
  })
  completedSections: CandidateProfileSectionEnum[];

  @StringArrayField({
    example: [CandidateProfileSectionEnum.WORK_EXPERIENCE],
    enum: CandidateProfileSectionEnum,
  })
  pendingSections: CandidateProfileSectionEnum[];
}

export class CandidateProfileResponseDto extends ContactResponseWithRelationsDto {
  @ApiProperty({ type: [ContactAddressResponseDto] })
  addresses: ContactAddressResponseDto[] | null;

  @ApiProperty({ type: [ContactEmploymentHistoryResponseDto] })
  employmentHistories: ContactEmploymentHistoryResponseDto[] | null;

  @ApiProperty({ type: [ContactEducationResponseDto] })
  educations: ContactEducationResponseDto[] | null;

  @ApiProperty({ type: [ContactDocumentResponseDto] })
  documents: ContactDocumentResponseDto[] | null;

  @ApiProperty({ type: [ContactLanguageResponseDto] })
  languages: ContactLanguageResponseDto[] | null;

  @ApiProperty({ type: [ContactReferenceResponseDto] })
  references: ContactReferenceResponseDto[] | null;

  @ApiProperty({ type: [ContactCertificationResponseDto] })
  certifications: ContactCertificationResponseDto[] | null;

  @ApiProperty({ type: CandidateProfileCompletionResponseDto })
  profileCompletion: CandidateProfileCompletionResponseDto;
}
