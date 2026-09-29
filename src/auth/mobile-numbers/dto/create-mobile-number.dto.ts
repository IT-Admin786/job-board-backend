import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsPhoneNumber } from 'class-validator';

import {
  BooleanField,
  MobileField,
  StringArrayField,
  UuidField,
} from '@/shared/decorators';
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

export class CreateManyMobileNumberDto {
  @StringArrayField({
    description: 'mobiles',
    example: ['8767876789'],
  })
  @IsPhoneNumber(undefined, { each: true })
  mobiles: string[];

  @UuidField({
    description: 'contact id',
  })
  contactId: string;

  @BooleanField({ description: 'verified' })
  verified: boolean;
}
