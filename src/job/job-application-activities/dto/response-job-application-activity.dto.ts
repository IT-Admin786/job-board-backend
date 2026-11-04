import { ApiProperty } from '@nestjs/swagger';

import { JobApplicationActivityTypeEnum } from '@/job/job-application-activities/types';
import { NameField, StringField, UuidField } from '@/shared/decorators';

export class JobApplicationActivityPerformerResponseDto {
  @UuidField({})
  contactId: string;

  @NameField({ example: 'Sarah' })
  firstName: string;

  @NameField({ example: 'Chen', nullable: true })
  lastName: string | null;
}

export class JobApplicationActivityResponseDto {
  @UuidField({})
  jobApplicationActivityId: string;

  @UuidField({})
  jobApplicationId: string;

  @StringField({
    example: JobApplicationActivityTypeEnum.STATUS_CHANGED,
    enum: JobApplicationActivityTypeEnum,
  })
  activityType: JobApplicationActivityTypeEnum;

  @StringField({ example: 'Moved to Shortlisted' })
  description: string;

  @UuidField({ nullable: true })
  performedBy: string | null;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    nullable: true,
    example: { from: 'applied', to: 'shortlisted' },
  })
  metadata: Record<string, unknown> | null;

  @ApiProperty({
    description: 'activity time',
    example: '2025-07-22T15:15:00.000Z',
  })
  createdAt: Date;

  @ApiProperty({
    type: JobApplicationActivityPerformerResponseDto,
    nullable: true,
  })
  performer: JobApplicationActivityPerformerResponseDto | null;
}
