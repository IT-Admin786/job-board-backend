import { ApiProperty } from '@nestjs/swagger';
import { Expose, Transform, Type } from 'class-transformer';

import { ApplicantJobResponseDto } from './response-applicant-details.dto';

// Response-only DTOs, built with plainToInstance + excludeExtraneousValues.
// They deliberately avoid the shared *Field decorators (and PickType, which
// inherits their @Transform metadata): those carry request-side transforms
// (trim, toLowerCase) that would alter response values or throw on null.

export class ApplicantDocumentResponseDto {
  @ApiProperty({ example: 'resume.pdf' })
  @Expose()
  name: string;

  @ApiProperty({ example: 'https://example.com/resume.pdf' })
  @Expose()
  attachmentUrl: string;

  @ApiProperty({
    example: '2026-11-14T10:30:00.000Z',
    type: 'string',
    format: 'date-time',
  })
  @Expose()
  createdAt: Date;
}

export class ApplicantCertificationResponseDto {
  @ApiProperty({ example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590' })
  @Expose()
  jobCertificationId: string;

  @ApiProperty({ example: 'Special Education' })
  @Expose()
  certificationArea: string;

  @ApiProperty({ example: 'Standard', nullable: true })
  @Expose()
  @Transform(
    ({ obj }: { obj: { areaType?: { name?: string } | null } }) =>
      obj.areaType?.name ?? null,
    { toClassOnly: true },
  )
  certificationAreaType: string | null;

  @ApiProperty({ example: 'CERT-12345', nullable: true })
  @Expose()
  @Transform(({ value }: { value?: string | null }) => value ?? null)
  certificateId: string | null;

  @ApiProperty({
    example: '2020-05-30',
    nullable: true,
    type: 'string',
    format: 'date-time',
  })
  @Expose()
  issueDate: Date | null;

  @ApiProperty({
    example: '2025-05-30',
    nullable: true,
    type: 'string',
    format: 'date-time',
  })
  @Expose()
  expirationDate: Date | null;

  @ApiProperty({ example: false })
  @Expose()
  doesNotExpire: boolean | null;
}

export class ApplicantWithDocumentsResponseDto {
  @ApiProperty({ example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590' })
  @Expose()
  jobApplicationId: string;

  @ApiProperty({ example: 'Jordan' })
  @Expose()
  firstName: string | null;

  @ApiProperty({ example: 'Taylor' })
  @Expose()
  lastName: string | null;

  @ApiProperty({ example: 'jordan@example.com' })
  @Expose()
  email: string | null;

  @ApiProperty({
    example: '2026-11-14T10:30:00.000Z',
    nullable: true,
    type: 'string',
    format: 'date-time',
  })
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
