import { ApiProperty, PickType } from '@nestjs/swagger';

import { ContactCertificationResponseDto } from '@/auth/contact-certifications/dto';
import {
  DateField,
  EmailField,
  NameField,
  StringField,
  UuidField,
} from '@/shared/decorators';
import {
  ApplicantAttachmentResponseDto,
  ApplicantJobResponseDto,
} from './response-applicant-details.dto';

export class ApplicantDocumentResponseDto extends PickType(
  ApplicantAttachmentResponseDto,
  ['name', 'attachmentUrl'] as const,
) {
  @DateField({ example: '2026-11-14T10:30:00.000Z' })
  createdAt: Date;
}

export class ApplicantCertificationResponseDto extends PickType(
  ContactCertificationResponseDto,
  [
    'certificationArea',
    'certificateId',
    'issueDate',
    'expirationDate',
    'doesNotExpire',
  ] as const,
) {
  @UuidField({})
  jobCertificationId: string;

  @StringField({ example: 'Standard', nullable: true })
  certificationAreaType: string | null;
}

export class ApplicantWithDocumentsResponseDto {
  @UuidField({})
  jobApplicationId: string;

  @NameField({ example: 'Jordan', nullable: true })
  firstName: string | null;

  @NameField({ example: 'Taylor', nullable: true })
  lastName: string | null;

  @EmailField({ example: 'jordan@example.com', nullable: true })
  email: string | null;

  @DateField({ example: '2026-11-14T10:30:00.000Z', nullable: true })
  appliedAt: Date | null;

  @ApiProperty({ type: ApplicantJobResponseDto })
  job: ApplicantJobResponseDto;

  @ApiProperty({ type: ApplicantDocumentResponseDto, nullable: true })
  resume: ApplicantDocumentResponseDto | null;

  @ApiProperty({ type: ApplicantDocumentResponseDto, nullable: true })
  coverLetter: ApplicantDocumentResponseDto | null;

  @ApiProperty({ type: [ApplicantCertificationResponseDto] })
  certifications: ApplicantCertificationResponseDto[];
}
