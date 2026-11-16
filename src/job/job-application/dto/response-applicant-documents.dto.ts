import { ApiProperty } from '@nestjs/swagger';
import { Expose, Transform, Type } from 'class-transformer';

import {
  BooleanField,
  DateField,
  StringField,
  UrlField,
  UuidField,
} from '@/shared/decorators';
import { ApplicantJobResponseDto } from './response-applicant-details.dto';

// Response-only DTOs, built with plainToInstance + excludeExtraneousValues,
// so every field needs @Expose. StringField trims string values. NameField,
// EmailField and PickType are avoided: EmailField's toLowerCase throws on null,
// NameField drops `nullable` from Swagger, and PickType would inherit
// request-side transforms from the parent DTOs.

export class ApplicantDocumentResponseDto {
  @StringField({ example: 'resume.pdf' })
  @Expose()
  name: string;

  @UrlField({ example: 'https://example.com/resume.pdf' })
  @Expose()
  attachmentUrl: string;

  @DateField({ example: '2026-11-14T10:30:00.000Z' })
  @Expose()
  createdAt: Date;
}

export class ApplicantCertificationResponseDto {
  @UuidField({})
  @Expose()
  jobCertificationId: string;

  @StringField({ example: 'Special Education' })
  @Expose()
  certificationArea: string;

  @StringField({ example: 'Standard', nullable: true })
  @Expose()
  @Transform(
    ({ obj }: { obj: { areaType?: { name?: string } | null } }) =>
      obj.areaType?.name ?? null,
    { toClassOnly: true },
  )
  certificationAreaType: string | null;

  @StringField({ example: 'CERT-12345', nullable: true })
  @Expose()
  @Transform(({ value }: { value?: string | null }) => value ?? null)
  certificateId: string | null;

  @DateField({ example: '2020-05-30', nullable: true })
  @Expose()
  issueDate: Date | null;

  @DateField({ example: '2025-05-30', nullable: true })
  @Expose()
  expirationDate: Date | null;

  @BooleanField({ example: false, nullable: true })
  @Expose()
  doesNotExpire: boolean | null;
}

export class ApplicantWithDocumentsResponseDto {
  @UuidField({ example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590' })
  @Expose()
  jobApplicationId: string;

  @ApiProperty({ example: 'Jordan', nullable: true })
  @Expose()
  firstName: string | null;

  @ApiProperty({ example: 'Taylor', nullable: true })
  @Expose()
  lastName: string | null;

  @ApiProperty({ example: 'jordan@example.com', nullable: true })
  @Expose()
  email: string | null;

  @DateField({ example: '2026-11-14T10:30:00.000Z', nullable: true })
  @Expose()
  appliedAt: Date | null;

  // ApplicantJobResponseDto is shared with the details endpoint and has no
  // @Expose, so the job is picked here instead of via @Type.
  @ApiProperty({ type: ApplicantJobResponseDto })
  @Expose()
  @Transform(({ obj }: { obj: { job: { jobId: string; title: string } } }) => ({
    jobId: obj.job.jobId,
    title: obj.job.title,
  }))
  job: ApplicantJobResponseDto;

  @ApiProperty({ type: ApplicantDocumentResponseDto, nullable: true })
  @Expose()
  @Type(() => ApplicantDocumentResponseDto)
  @Transform(
    ({ value }: { value?: ApplicantDocumentResponseDto | null }) =>
      value ?? null,
  )
  resume: ApplicantDocumentResponseDto | null;

  @ApiProperty({ type: ApplicantDocumentResponseDto, nullable: true })
  @Expose()
  @Type(() => ApplicantDocumentResponseDto)
  @Transform(
    ({ value }: { value?: ApplicantDocumentResponseDto | null }) =>
      value ?? null,
  )
  coverLetter: ApplicantDocumentResponseDto | null;

  @ApiProperty({ type: [ApplicantCertificationResponseDto] })
  @Expose()
  @Type(() => ApplicantCertificationResponseDto)
  @Transform(
    ({ value }: { value?: ApplicantCertificationResponseDto[] | null }) =>
      value ?? [],
  )
  certifications: ApplicantCertificationResponseDto[];
}
