import {
  DateField,
  EmailField,
  MobileField,
  NameField,
  StringField,
} from '@/shared/decorators';
import { BaseAddressRequestDto } from '@/shared/dto';

export class CreateContactReferenceDto extends BaseAddressRequestDto {
  @NameField({
    description: 'First name of the reference',
    example: 'Jane',
  })
  firstName: string;

  @NameField({
    description: 'Last name of the reference',
    example: 'Doe',
  })
  lastName: string;

  @NameField({
    description: 'Title of the reference',
    example: 'Principal',
  })
  title: string;

  @NameField({
    description: 'Relationship with the reference',
    example: 'Former manager',
    maxLength: 255,
  })
  relationship: string;

  @EmailField({
    description: 'Email of the reference',
    example: 'jane.doe@campbell.edu',
  })
  email: string;

  @MobileField({
    description: 'Mobile number of the reference',
    example: '5559876543',
  })
  mobile: string;

  @DateField({
    description: 'Known from date',
    example: '2018-01-01',
  })
  fromDate: string;

  @DateField({
    description: 'Known to date',
    example: '2023-06-30',
  })
  toDate: string;

  @StringField({
    description: 'Reference letter',
    example: 'https://example.com/reference-letter.pdf',
    optional: true,
  })
  referenceLetter?: string;
}
