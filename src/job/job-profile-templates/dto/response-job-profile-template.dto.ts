import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { JobProfileTemplateTypeEnum } from '@/job/types';
import { BaseResponseDto } from '@/shared/dto';

export class JobProfileTemplateResponseDto extends BaseResponseDto {
  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  jobProfileTemplateId: string;

  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  jobProfileId: string;

  @ApiProperty({
    example: JobProfileTemplateTypeEnum.DESCRIPTION,
    enum: JobProfileTemplateTypeEnum,
  })
  type: JobProfileTemplateTypeEnum;

  @ApiProperty({
    example: 'We are looking for a passionate software engineer...',
  })
  content: string;

  @ApiPropertyOptional({ example: '2025-02-02' })
  deactivatedAt?: Date;
}
