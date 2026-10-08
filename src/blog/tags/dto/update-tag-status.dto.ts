import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';

import { ActiveStatusEnum } from '@/shared/types';

export class UpdateTagStatusDto {
  @ApiProperty({
    description:
      'tag status; inactive tags stay on blogs they are already assigned to but cannot be newly assigned',
    enum: ActiveStatusEnum,
    example: ActiveStatusEnum.INACTIVE,
  })
  @IsEnum(ActiveStatusEnum)
  status: ActiveStatusEnum;
}
