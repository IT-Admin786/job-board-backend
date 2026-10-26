import { ArrayMinSize } from 'class-validator';

import { UuidArrayField, UuidField } from '@/shared/decorators';

export class DeleteManyContactReferencesDto {
  @UuidField({ description: 'contact the references belong to' })
  contactId: string;

  @UuidArrayField({
    description: 'contact references ids',
    example: ['40d625c5-3af1-46ee-8ab9-4414825fb7c6'],
  })
  @ArrayMinSize(1)
  contactReferenceIds: string[];
}
