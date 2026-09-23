import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { BaseFilterRequestDto } from '@/shared/dto';
import { OauthProviderEnum } from '@/shared/types';

export class FindOauthAccountDto extends BaseFilterRequestDto {
  @ApiPropertyOptional({
    description: 'oauth provider name',
    enum: OauthProviderEnum,
    example: OauthProviderEnum.GOOGLE,
  })
  @IsEnum(OauthProviderEnum)
  @IsOptional()
  provider?: OauthProviderEnum;
}
