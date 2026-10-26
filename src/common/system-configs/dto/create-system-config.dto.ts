import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';

import { InputTypesEnum } from '@/shared/types';

export class CreateSystemConfigDto {
  @ApiProperty({
    description: 'name of config key',
    example: 'ENABLE_DEBUGGING',
  })
  @IsString()
  configKey: string;

  @ApiProperty({
    description: 'name of config value',
    example: 'TRUE',
  })
  @IsString()
  configValue: string;

  @ApiProperty({
    description: 'type of config value',
    example: InputTypesEnum.BOOLEAN,
  })
  @IsEnum(InputTypesEnum)
  inputType: InputTypesEnum;

  @ApiPropertyOptional({
    description: 'what the config controls',
    example: 'Enables debug logging',
  })
  @IsOptional()
  @IsString()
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
