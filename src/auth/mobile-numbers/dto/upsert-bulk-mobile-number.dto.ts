import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayMinSize, IsArray, IsEnum, ValidateNested } from 'class-validator';

import { IsUniqueMobiles } from '@/auth/mobile-numbers/decorators';
import {
  BooleanField,
  JsonNested,
  MobileField,
  StringField,
  UuidField,
} from '@/shared/decorators';
import { MobileTypeEnum } from '@/shared/types';

export class UpsertMobileNumberItemDto {
  // Omitted and null both skip validation. Marked nullable in the schema
  // only: nullable on the field decorator would make validation reject null.
  @ApiPropertyOptional({ nullable: true, type: 'string', format: 'uuid' })
  @UuidField({
    description:
      'id of an existing mobile number to update; omit it or send null to create one',
    optional: true,
  })
  mobileId?: string | null;

  @MobileField({
    description: 'mobile',
    example: '8767876789',
  })
  mobile: string;

  @StringField({
    description: 'mobile type',
    enum: MobileTypeEnum,
    example: MobileTypeEnum.PERSONAL,
    optional: true,
  })
  @IsEnum(MobileTypeEnum)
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
