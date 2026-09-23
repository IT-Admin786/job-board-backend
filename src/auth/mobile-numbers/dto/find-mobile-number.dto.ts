import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { BooleanQueryField, UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';
import { BooleanStatusEnum, MobileTypeEnum } from '@/shared/types';

export class FindMobileNumberDto extends BaseFilterRequestDto {
  @UuidField({
    description: 'contact id assigned to the phone number',
    optional: true,
  })
  contactId?: string;

  @ApiPropertyOptional({
    description: 'phone type',
    enum: MobileTypeEnum,
    example: MobileTypeEnum.PERSONAL,
  })
  @IsEnum(MobileTypeEnum)
  @IsOptional()
  mobileType?: MobileTypeEnum;

  @BooleanQueryField({
    description: 'verified',
    example: BooleanStatusEnum.ALL,
    optional: true,
  })
  verified: BooleanStatusEnum;
}
