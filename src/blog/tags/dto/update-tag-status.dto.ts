import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';

import { TagStatusEnum } from '@/blog/types';

export class UpdateTagStatusDto {
  @ApiProperty({
    description:
      'tag status; inactive tags stay on blogs they are already assigned to but cannot be newly assigned',
    enum: TagStatusEnum,
    example: TagStatusEnum.INACTIVE,
  })
  @IsEnum(TagStatusEnum)
  status: TagStatusEnum;
}
