import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';

import { JobStatusEnum } from '@/job/types';
import { DateField, NumberField, StringField } from '@/shared/decorators';

export class JobPerformanceSchoolResponseDto {
  @DateField({
    example: '2026-01-01',
    description:
      'when staff verified the school; null for one an employer added',
  })
  verifiedAt: string | null;
}

export class JobPerformanceResponseDto {
  @StringField({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  jobId: string;

  @StringField({ example: 'Special Education Teacher' })
  title: string;

  @StringField({ example: 'special-education-teacher' })
  slug: string;

  @StringField({ example: JobStatusEnum.OPEN, enum: JobStatusEnum })
  @IsEnum(JobStatusEnum)
  status: JobStatusEnum | null;

  @NumberField({ example: 24 })
  totalApplicants: number;

  @DateField({ example: '2026-01-01' })
  postedOn: string | null;

  @DateField({ example: '2026-02-01' })
  expiresAt: string | null;

  @DateField({
    example: '2026-01-15T10:30:00.000Z',
    nullable: true,
    description:
      'last time the job was created, updated, deleted, restored or opened by its employer',
  })
  lastActivityAt: string | null;

  @DateField({
    example: '2026-01-20T08:00:00.000Z',
    description: 'when the latest applicant applied; null without applicants',
    nullable: true,
  })
  lastAppliedAt: string | null;

  @ApiProperty({ type: JobPerformanceSchoolResponseDto, nullable: true })
  school: JobPerformanceSchoolResponseDto | null;
}
