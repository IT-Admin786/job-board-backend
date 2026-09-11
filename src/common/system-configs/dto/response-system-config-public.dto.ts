import { IsEnum } from 'class-validator';

import { StringField } from '@/shared/decorators';
import { InputTypesEnum } from '@/shared/types';

export class SystemConfigPublicResponseDto {
  @StringField({
    example: 'PATH_KEYS',
  })
  configKey: string;

  @StringField({
    example: 'key_value',
  })
  configValue: string;

  @StringField({
    example: InputTypesEnum.BOOLEAN,
  })
  @IsEnum(InputTypesEnum)
  inputType: string;
}
