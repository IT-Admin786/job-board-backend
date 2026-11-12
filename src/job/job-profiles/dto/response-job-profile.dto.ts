import { ApiProperty } from '@nestjs/swagger';

import { PublicJobCategoryResponseDto } from '@/job/job-categories/dto';
import { DateField, StringField, UuidField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class JobProfileResponseDto extends BaseResponseDto {
  @StringField({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  jobProfileId: string;

  @StringField({ example: 'Software Engineer' })
  name: string;

  @UuidField({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  jobCategoryId: string;

  // Joined by the job profile endpoints, not where a profile is embedded in a job.
  @ApiProperty({ type: PublicJobCategoryResponseDto, required: false })
  category?: PublicJobCategoryResponseDto;

  @DateField({
    example: '2025-02-02',
    nullable: true,
  })
  deactivatedAt: Date | null;
}
