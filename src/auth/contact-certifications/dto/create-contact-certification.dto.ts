import {
  BooleanField,
  DateField,
  NameField,
  StringField,
  UuidField,
} from '@/shared/decorators';

export class CreateContactCertificationDto {
  @UuidField({ description: 'contact the certification belongs to' })
  contactId: string;

  @UuidField({
    description:
      'certification area, its name is stored as the certification area. null unlinks the area and keeps the stored name',
    optional: true,
    nullable: true,
  })
  certificationAreaId?: string | null;

  @NameField({
    description:
      'certification area name, required when certificationAreaId is not sent. Ignored when certificationAreaId is sent: the area name is used. On update, a different name sent without certificationAreaId unlinks the area; resending the stored name keeps it',
    example: 'Special Education',
    optional: true,
  })
  certificationArea?: string;

  @StringField({
    description: 'id printed on the certificate',
    example: 'CERT-12345',
    optional: true,
    nullable: true,
  })
  certificateId?: string | null;

  @DateField({
    description: 'issue date',
    example: '2020-05-30',
    optional: true,
    nullable: true,
  })
  issueDate?: string | null;

  @DateField({
    description: 'expiration date',
    example: '2025-05-30',
    optional: true,
    nullable: true,
  })
  expirationDate?: string | null;

  @BooleanField({
    description: 'whether the certification never expires',
    example: false,
    optional: true,
    nullable: true,
  })
  doesNotExpire?: boolean | null;

  @StringField({
    description: 'address of the issuing authority',
    example: 'New York, USA',
    optional: true,
    nullable: true,
  })
  address?: string | null;
}
