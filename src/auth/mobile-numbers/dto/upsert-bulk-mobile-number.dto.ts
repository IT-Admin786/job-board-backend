import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsOptional,
  ValidateNested,
} from 'class-validator';

import { IsUniqueMobiles } from '@/auth/mobile-numbers/decorators';
import {
  BooleanField,
  JsonNested,
  MobileField,
  UuidField,
} from '@/shared/decorators';
import { MobileTypeEnum } from '@/shared/types';

export class UpsertMobileNumberItemDto {
  @UuidField({
    description:
      'id of an existing mobile number to update, omit it to create one',
    optional: true,
  })
  mobileId?: string;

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

  @BooleanField({
    description:
      'whether the mobile is verified, omit it to keep the current status',
    example: false,
    optional: true,
  })
  verified?: boolean;
}

export class UpsertManyMobileNumbersDto {
  @UuidField({ description: 'contact the mobile numbers belong to' })
  contactId: string;

  @ApiProperty({ type: [UpsertMobileNumberItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @IsUniqueMobiles()
  @JsonNested(() => UpsertMobileNumberItemDto)
  mobiles: UpsertMobileNumberItemDto[];
}
