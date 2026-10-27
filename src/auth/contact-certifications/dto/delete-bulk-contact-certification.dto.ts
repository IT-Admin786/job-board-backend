import { ArrayMinSize } from 'class-validator';

import { UuidArrayField, UuidField } from '@/shared/decorators';

export class DeleteManyContactCertificationsDto {
  @UuidField({ description: 'contact the certifications belong to' })
  contactId: string;

  @UuidArrayField({
    description: 'contact certifications ids',
    example: ['40d625c5-3af1-46ee-8ab9-4414825fb7c6'],
  })
  @ArrayMinSize(1)
  contactCertificationIds: string[];
}
