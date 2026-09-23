import { ApiProperty } from '@nestjs/swagger';

import { DateField, MobileField, UuidField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';
import { MobileTypeEnum } from '@/shared/types';

export class MobileNumberResponseDto extends BaseResponseDto {
  @UuidField({ description: 'mobile id' })
  mobileId: string;

  @UuidField({ description: 'contact id' })
  contactId: string;

  @MobileField({ description: 'mobile' })
  mobile: string;

  @DateField({ description: 'verified at', optional: true })
  verifiedAt: Date | null;

  @ApiProperty({
    description: 'email type',
    enum: MobileTypeEnum,
    example: MobileTypeEnum.PERSONAL,
  })
  mobileType: MobileTypeEnum;
}
