import { DateField, StringField, UuidField } from '@/shared/decorators';
import { BaseAddressResponseDto } from '@/shared/dto';

export class ContactReferenceResponseDto extends BaseAddressResponseDto {
  @UuidField({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  contactReferenceId: string;

  @UuidField({ example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590' })
  contactId: string;

  @StringField({ example: 'John' })
  firstName: string;

  @StringField({ example: 'Doe' })
  lastName: string;

  @StringField({ example: 'Principal' })
  title: string;

  @StringField({ example: 'Former supervisor' })
  relationship: string;

  @StringField({ example: 'john.doe@example.com' })
  email: string;

  @StringField({ example: '8767876789' })
  mobile: string;

  @DateField({ example: '2018-06-01' })
  fromDate: Date;

  @DateField({ example: '2021-06-01' })
  toDate: Date;

  @StringField({
    example: 'https://example.com/reference-letter.pdf',
    nullable: true,
  })
  referenceLetter: string | null;
}
