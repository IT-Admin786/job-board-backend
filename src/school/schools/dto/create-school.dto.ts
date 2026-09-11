import { StringField, UrlField, UuidField } from '@/shared/decorators';

export class CreateSchoolDto {
  @UuidField({ description: 'district id' })
  districtId: string;

  @StringField({ description: 'school name', example: 'Meridian School 1' })
  name: string;

  @StringField({
    description: 'description',
    optional: true,
    example: 'Put anything',
  })
  description?: string;

  @StringField({ description: 'slug', example: 'meridian-school-1' })
  slug: string;

  @UrlField({
    description: 'website',
    example: 'https://example.com',
    optional: true,
  })
  website?: string;

  @UrlField({
    description: 'logo url',
    example: 'https://example.com',
    optional: true,
  })
  logoUrl?: string;

  @StringField({
    description: 'contact mobile',
    example: '9988776633',
    optional: true,
  })
  contactMobile?: string;

  @UuidField({ description: 'address id', optional: true })
  addressId?: string;
}
