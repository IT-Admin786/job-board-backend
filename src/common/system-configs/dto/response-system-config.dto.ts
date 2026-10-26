import { ApiProperty } from '@nestjs/swagger';

import { BaseResponseDto } from '@/shared/dto';
import { InputTypesEnum } from '@/shared/types';

export class SystemConfigResponseDto extends BaseResponseDto {
  @ApiProperty({ example: '' })
  systemConfigId: string;

  @ApiProperty({ example: 'PATH_KEYS' })
  configKey: string;

  @ApiProperty({ example: 'key_value' })
  configValue: string;

  @ApiProperty({ example: InputTypesEnum.STRING })
  inputType: string;

  @ApiProperty({ example: 'Enables debug logging', nullable: true })
  description: string | null;

  @ApiProperty({ example: true })
  isSystemDefined: boolean;

  @ApiProperty({ example: null })
  deactivatedAt: Date | null;
}
