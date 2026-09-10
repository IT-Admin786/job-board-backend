import { ApiProperty } from '@nestjs/swagger';

import { JobApplicationStatusEnum } from '@/job/types';
import {
  DateField,
  NameField,
  StringField,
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
  middleName?: string | null;

  @NameField({
    example: 'Doe',
    optional: true,
  })
  lastName?: string | null;

  @StringField({
    example: '1',
  })
  primaryMobileCountryCode: string;

  @StringField({
    example: '9998887777',
  })
  primaryMobile: string;

  @StringField({
    optional: true,
  })
  coverLetter?: string | null;

  @ApiProperty({
    enum: JobApplicationStatusEnum,
    example: JobApplicationStatusEnum.APPLIED,
  })
  status: JobApplicationStatusEnum;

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
