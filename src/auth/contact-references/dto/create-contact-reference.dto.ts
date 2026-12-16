import {
  DateField,
  EmailField,
  MobileField,
  NameField,
  StringField,
  UuidField,
} from '@/shared/decorators';
import { BaseAddressRequestDto } from '@/shared/dto';

export class CreateContactReferenceDto extends BaseAddressRequestDto {
  @UuidField({ description: 'contact the reference belongs to' })
  contactId: string;

  @NameField({
    description: 'first name of the reference',
    example: 'John',
  })
  firstName: string;

  @NameField({
    description: 'last name of the reference',
    example: 'Doe',
  })
  lastName: string;

  @NameField({
    description: 'job title of the reference',
    example: 'Principal',
  })
  title: string;

  @StringField({
    description: 'relationship of the reference with the contact',
    example: 'Former supervisor',
  })
  relationship: string;

  @EmailField({
    description: 'email of the reference',
    example: 'john.doe@example.com',
  })
  email: string;

  @MobileField({
    description: 'mobile of the reference',
    example: '8767876789',
  })
  mobile: string;

  @DateField({
    description: 'date the contact started knowing the reference',
    example: '2018-06-01',
  })
  fromDate: string;

  @DateField({
    description: 'date the contact stopped working with the reference',
    example: '2021-06-01',
  })
  toDate: string;

  @StringField({
    description: 'reference letter',
    example: 'https://example.com/reference-letter.pdf',
    optional: true,
    nullable: true,
  })
  referenceLetter?: string | null;
}
