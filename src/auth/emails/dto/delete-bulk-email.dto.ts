import { ArrayMinSize } from 'class-validator';

import { UuidArrayField, UuidField } from '@/shared/decorators';

export class DeleteManyEmailsDto {
  @UuidField({ description: 'contact the emails belong to' })
  contactId: string;

  @UuidArrayField({
    description: 'emails ids',
    example: ['f759f5f3-8e13-4ca1-8555-7c3386db6590'],
  })
  @ArrayMinSize(1)
  emailIds: string[];
}
