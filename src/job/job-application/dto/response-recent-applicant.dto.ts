import { IsEnum } from 'class-validator';

import { JobApplicationStatusEnum } from '@/job/types';
import { DateField, StringField, UuidField } from '@/shared/decorators';

export class RecentApplicantResponseDto {
  @UuidField({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  jobApplicationId: string;

  @StringField({ example: 'Jane Marie Doe', nullable: true })
  candidateName: string | null;

  @UuidField({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  jobId: string;

  @StringField({ example: 'Special Education Teacher' })
  jobTitle: string;

  @DateField({ example: '2026-10-01T10:30:00.000Z', nullable: true })
  applicationDate: Date | null;

  @StringField({
    example: JobApplicationStatusEnum.APPLIED,
    enum: JobApplicationStatusEnum,
  })
  @IsEnum(JobApplicationStatusEnum)
  currentStage: JobApplicationStatusEnum;
}
