import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';

import { UuidField } from '@/shared/decorators';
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

  @UuidField({ description: 'provider user id' })
  providerUserId: string;
}
