import { ApiProperty } from '@nestjs/swagger';

import { JobProfileResponseDto } from '@/job/job-profiles/dto';
import { BooleanField, DateField, UuidField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class JobProfileScreeningQuestionResponseDto extends BaseResponseDto {
  @UuidField({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  jobProfileScreeningQuestionId: string;

  @UuidField({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  screeningQuestionId: string;

  @UuidField({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  jobProfileId: string;

  @BooleanField({ example: false })
  dealBreaker: boolean;

  @BooleanField({ example: false })
  isRequired: boolean;

  @ApiProperty({ type: JobProfileResponseDto })
  profile: JobProfileResponseDto;

  @DateField({ example: '2025-02-02' })
  deactivatedAt: Date | null;
}
