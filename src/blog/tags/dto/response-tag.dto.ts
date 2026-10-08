import { ApiProperty } from '@nestjs/swagger';

import { BaseResponseDto } from '@/shared/dto';
import { ActiveStatusEnum } from '@/shared/types';

export class TagResponseDto extends BaseResponseDto {
  @ApiProperty({ example: '3f1c2a8e-5b7d-4e2f-9a6c-1d8e4b7a2c90' })
  tagId: string;

  @ApiProperty({ example: 'Technology' })
  name: string;

  @ApiProperty({ enum: ActiveStatusEnum, example: ActiveStatusEnum.ACTIVE })
  status: ActiveStatusEnum;
}
