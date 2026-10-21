import {
  BooleanField,
  DateField,
  NameField,
  StringField,
  UuidField,
} from '@/shared/decorators';

export class CreateContactCertificationDto {
  @NameField({
    description: 'Certification area',
    example: 'Special Education Pathology',
    maxLength: 255,
  })
  certificationArea: string;

  @UuidField({
    description: 'Certification area id',
    example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590',
    optional: true,
  })
  certificationAreaId?: string;

  @UuidField({
    description: 'Certification area type id',
    example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590',
    optional: true,
  })
  certificationAreaTypeId?: string;

  @StringField({
    description: 'Certificate id',
    example: 'CERT-123456',
    optional: true,
  })
  certificateId?: string;

  @DateField({
    description: 'Issue date',
    example: '2022-01-01',
    optional: true,
  })
  issueDate?: string;

  @DateField({
    description: 'Expiration date',
    example: '2027-01-01',
    optional: true,
  })
  expirationDate?: string;

  @BooleanField({
    description: 'True when the certification has no expiration date',
    example: false,
    optional: true,
  })
  doesNotExpire?: boolean;

  @StringField({
    description: 'Issuing location',
    example: 'Metuchen, New Jersey',
    optional: true,
  })
  address?: string;
}
