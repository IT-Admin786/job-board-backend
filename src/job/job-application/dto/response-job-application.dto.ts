import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';

import { JobAttachmentEntity } from '@/job/job-attachments/entity';
import { JobApplicationStatusEnum } from '@/job/types';
import {
  DateField,
  NameField,
  StringField,
  UrlField,
  UuidField,
} from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class JobApplicationResponseDto extends BaseResponseDto {
  @UuidField({})
  jobApplicationId: string;

  @UuidField({
    description: 'id of the job this application belongs to',
  })
  jobId: string;

  @UuidField({
    description: 'id of the applicant contact',
    optional: true,
  })
  contactId?: string | null;

  @NameField({
    example: 'John',
  })
  firstName?: string | null;

  @NameField({
    example: 'D',
    optional: true,
  })
  middleName?: string | null;

  @NameField({
    example: 'Doe',
    optional: true,
  })
  lastName?: string | null;

  @StringField({
    example: '9998887777',
    optional: true,
  })
  primaryMobile?: string | null;

  @ApiPropertyOptional({
    type: JobAttachmentEntity,
    nullable: true,
  })
  coverLetter?: JobAttachmentEntity | null;

  @ApiPropertyOptional({
    type: JobAttachmentEntity,
    nullable: true,
  })
  resume?: JobAttachmentEntity | null;

  @UrlField({
    example: 'https://www.linkedin.com/in/john-doe',
    optional: true,
  })
  linkedinUrl?: string | null;

  @StringField({
    optional: true,
    example: JobApplicationStatusEnum.APPLIED,
  })
  @IsEnum(JobApplicationStatusEnum)
  status?: JobApplicationStatusEnum | null;

  @DateField({
    optional: true,
  })
  appliedAt?: Date | null;

  @DateField({
    optional: true,
  })
  reviewedAt?: Date | null;

  @StringField({
    optional: true,
  })
  remark?: string | null;
}
