import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';

import { StringField, UuidField } from '@/shared/decorators';
import { OauthProviderEnum } from '@/shared/types';

export class CreateOauthAccountDto {
  @UuidField({ description: 'contact id' })
  contactId: string;

  @ApiProperty({
    description: 'oauth provider name',
    enum: OauthProviderEnum,
    example: OauthProviderEnum.GOOGLE,
  })
  @IsEnum(OauthProviderEnum)
  provider: OauthProviderEnum;

  @StringField({
    description: 'provider user id',
    example: '109876543210987654321',
  })
  providerUserId: string;
}
