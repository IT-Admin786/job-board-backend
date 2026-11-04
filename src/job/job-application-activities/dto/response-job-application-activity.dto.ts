import { ApiProperty } from '@nestjs/swagger';

import { ContactResponseDto } from '@/auth/contacts/dto';
import { JobApplicationActivityTypeEnum } from '@/job/job-application-activities/types';
import { StringField, UuidField } from '@/shared/decorators';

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
    description: 'activity time',
    example: '2025-07-22T15:15:00.000Z',
  })
  createdAt: Date;

  @ApiProperty({
    type: ContactResponseDto,
    nullable: true,
  })
  performer: ContactResponseDto | null;
}
