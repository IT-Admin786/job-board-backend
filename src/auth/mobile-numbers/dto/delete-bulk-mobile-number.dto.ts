import { ArrayMinSize } from 'class-validator';

import { UuidArrayField, UuidField } from '@/shared/decorators';

export class DeleteManyMobileNumbersDto {
  @UuidField({ description: 'contact the mobile numbers belong to' })
  contactId: string;

  @UuidArrayField({
    description: 'mobile ids',
    example: ['f759f5f3-8e13-4ca1-8555-7c3386db6590'],
  })
  @ArrayMinSize(1)
  mobileIds: string[];
}
