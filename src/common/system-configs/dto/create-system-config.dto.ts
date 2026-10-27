import { IsEnum } from 'class-validator';

import { BooleanField, StringField } from '@/shared/decorators';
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

  @BooleanField({
    description: 'is the config key system defined',
    example: true,
    optional: true,
  })
  isSystemDefined?: boolean;
}
