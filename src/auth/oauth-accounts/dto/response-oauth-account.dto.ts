import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';

import { UuidField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';
import { OauthProviderEnum } from '@/shared/types';

export class OauthAccountResponseDto extends BaseResponseDto {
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
