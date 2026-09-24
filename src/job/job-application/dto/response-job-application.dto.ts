import { ApiProperty } from '@nestjs/swagger';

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
  })
  contactId: string;

  @NameField({
    example: 'John',
  })
  firstName: string;

  @NameField({
    example: 'D',
    optional: true,
  })
  middleName?: string;

  @NameField({
    example: 'Doe',
    optional: true,
  })
  lastName?: string;

  @StringField({
    example: '9998887777',
  })
  primaryMobile: string;

  @StringField({
    optional: true,
  })
  coverLetter?: string;

  @UrlField({
    example: 'https://www.linkedin.com/in/john-doe',
    optional: true,
  })
  linkedinUrl?: string;

  @ApiProperty({
    enum: JobApplicationStatusEnum,
    example: JobApplicationStatusEnum.APPLIED,
  })
  status: JobApplicationStatusEnum;

  @DateField({
    optional: true,
  })
  appliedAt?: Date;

  @DateField({
    optional: true,
  })
  reviewedAt?: Date;

  @StringField({
    optional: true,
  })
  remark?: string;
}
