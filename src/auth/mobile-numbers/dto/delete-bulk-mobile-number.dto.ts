import { ApiProperty } from '@nestjs/swagger';
import { ArrayMinSize, IsArray, IsUUID } from 'class-validator';

import { UuidField } from '@/shared/decorators';

export class DeleteManyMobileNumbersDto {
  @UuidField({ description: 'contact the mobile numbers belong to' })
  contactId: string;

  @ApiProperty({
    type: [String],
    example: ['f759f5f3-8e13-4ca1-8555-7c3386db6590'],
  })
  @IsArray()
  @ArrayMinSize(1)
  @IsUUID('all', { each: true })
  mobileIds: string[];
}
