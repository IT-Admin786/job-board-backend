import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { BooleanField, MobileField, UuidField } from '@/shared/decorators';
import { MobileTypeEnum } from '@/shared/types';

export class CreateMobileNumberDto {
  @MobileField({
    description: 'mobile',
    example: '8767876789',
  })
  mobile: string;

  @ApiPropertyOptional({
    description: 'mobile type',
    enum: MobileTypeEnum,
    example: MobileTypeEnum.PERSONAL,
  })
  @IsEnum(MobileTypeEnum)
  @IsOptional()
  mobileType?: MobileTypeEnum;

  @UuidField({
    description: 'contact id',
  })
  contactId: string;

  @BooleanField({ description: 'verified' })
  verified: boolean;
}
