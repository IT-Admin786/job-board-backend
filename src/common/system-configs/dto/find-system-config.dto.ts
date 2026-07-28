import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { BaseFilterRequestDto } from '@/shared/dto';
import {
  ActiveStatusEnum,
  BooleanStatusEnum,
  InputTypesEnum,
} from '@/shared/types';

export class FindSystemConfigDto extends BaseFilterRequestDto {
  @ApiPropertyOptional({
    description: 'type of the the system config key',
    example: InputTypesEnum.STRING,
    enum: InputTypesEnum,
  })
  @IsOptional()
  @IsEnum(InputTypesEnum)
  inputType?: InputTypesEnum;

  @ApiPropertyOptional({
    description: 'system defined status of the system config',
    example: BooleanStatusEnum.ALL,
    enum: BooleanStatusEnum,
  })
  @IsOptional()
  @IsEnum(BooleanStatusEnum)
  systemDefined?: BooleanStatusEnum;

  @ApiPropertyOptional({
    description: 'active status of the system config',
    example: ActiveStatusEnum.ALL,
    enum: ActiveStatusEnum,
  })
  @IsOptional()
  @IsEnum(ActiveStatusEnum)
  activeStatus?: ActiveStatusEnum;
}
