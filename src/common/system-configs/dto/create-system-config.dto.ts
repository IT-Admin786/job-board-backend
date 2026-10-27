import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsEnum, IsOptional } from 'class-validator';

import { StringField } from '@/shared/decorators';
import { InputTypesEnum } from '@/shared/types';

export class CreateSystemConfigDto {
  @StringField({
    description: 'name of config key',
    example: 'ENABLE_DEBUGGING',
  })
  configKey: string;

  @StringField({
    description: 'name of config value',
    example: 'TRUE',
  })
  configValue: string;

  @StringField({
    description: 'type of config value',
    enum: InputTypesEnum,
    example: InputTypesEnum.BOOLEAN,
  })
  @IsEnum(InputTypesEnum)
  inputType: InputTypesEnum;

  @StringField({
    description: 'what the config controls',
    example: 'Enables debug logging',
    optional: true,
  })
  description?: string;

  @ApiPropertyOptional({
    description: 'is the config key system defined',
    example: true,
  })
  @Type(() => Boolean)
  @IsOptional()
  @IsBoolean()
  isSystemDefined?: boolean;
}
