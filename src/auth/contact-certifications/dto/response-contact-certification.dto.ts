import {
  BooleanField,
  DateField,
  StringField,
  UuidField,
} from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class ContactCertificationResponseDto extends BaseResponseDto {
  @UuidField({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  contactCertificationId: string;

  @UuidField({ example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590' })
  contactId: string;

  @StringField({ example: 'Special Education' })
  certificationArea: string;

  @UuidField({
    example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590',
    nullable: true,
  })
  certificationAreaId?: string | null;

  @StringField({ example: 'CERT-12345', nullable: true })
  certificateId?: string | null;

  @DateField({ example: '2020-05-30', nullable: true })
  issueDate: Date | null;

  @DateField({ example: '2025-05-30', nullable: true })
  expirationDate: Date | null;

  @BooleanField({ example: false, nullable: true })
  doesNotExpire: boolean | null;

  @StringField({ example: 'New York, USA', nullable: true })
  address: string | null;
}
