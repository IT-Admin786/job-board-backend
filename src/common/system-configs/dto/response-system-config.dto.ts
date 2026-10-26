import {
  BooleanField,
  DateField,
  StringField,
  UuidField,
} from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';
import { InputTypesEnum } from '@/shared/types';

export class SystemConfigResponseDto extends BaseResponseDto {
  @UuidField({})
  systemConfigId: string;

  @StringField({ example: 'PATH_KEYS' })
  configKey: string;

  @StringField({ example: 'key_value' })
  configValue: string;

  @StringField({ example: InputTypesEnum.STRING })
  inputType: string;

  @StringField({ example: 'Enables debug logging', nullable: true })
  description: string | null;

  @BooleanField({ example: true })
  isSystemDefined: boolean;

  @DateField({ example: '2025-02-02', nullable: true })
  deactivatedAt: Date | null;
}
