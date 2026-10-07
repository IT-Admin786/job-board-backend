import {
  BooleanField,
  DateField,
  NameField,
  StringField,
  UuidField,
} from '@/shared/decorators';

export class CreatePublicJobCertificationDto {
  @UuidField({
    example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590',
    optional: true,
  })
  certificationAreaId?: string;

  @NameField({
    example: 'Special Education Pathology',
  })
  certificationArea: string;

  @StringField({
    example: 'CERT-123456',
    optional: true,
  })
  certificateId?: string;

  @DateField({
    example: '2022-01-01',
    optional: true,
  })
  issueDate?: string;

  @DateField({
    example: '2027-01-01',
    optional: true,
  })
  expirationDate?: string | null;

  @BooleanField({
    example: false,
    description: 'True when the certification has no expiration date',
    optional: true,
  })
  doesNotExpire?: boolean;

  @StringField({
    example: 'New Jersey',
    optional: true,
  })
  certificationState?: string;
}
