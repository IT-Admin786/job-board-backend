import { IsEnum } from 'class-validator';

import { JobStatusEnum } from '@/job/types';
import { DateField, NumberField, StringField } from '@/shared/decorators';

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
  postedOn: Date | null;

  @DateField({ example: '2026-02-01' })
  expiresAt: Date | null;
}
