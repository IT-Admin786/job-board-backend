import {
  BooleanField,
  DateField,
  StringField,
  UuidField,
} from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class ContactEmploymentHistoryResponseDto extends BaseResponseDto {
  @UuidField({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  contactEmploymentHistoryId: string;

  @UuidField({ example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590' })
  contactId: string;

  @UuidField({
    example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590',
    nullable: true,
  })
  schoolId: string | null;

  @StringField({ example: 'Campbell Elementary School' })
  schoolName: string;

  @StringField({ example: 'Science Teacher' })
  title: string;

  @StringField({ example: 'Campbell School District', nullable: true })
  employerName: string | null;

  @StringField({ example: '221B Baker Street', nullable: true })
  employerAddressLine1: string | null;

  @StringField({ example: 'Suite 4', nullable: true })
  employerAddressLine2: string | null;

  @StringField({ example: 'New York', nullable: true })
  employerCity: string | null;

  @StringField({ example: 'New York', nullable: true })
  employerState: string | null;

  @StringField({ example: '10001', nullable: true })
  employerZipcode: string | null;

  @StringField({ example: '8767876789', nullable: true })
  employerMobile: string | null;

  @StringField({ example: 'hr@school.com', nullable: true })
  employerEmail: string | null;

  @StringField({ example: 'Jane Doe', nullable: true })
  supervisorName: string | null;

  @StringField({ example: '8767876789', nullable: true })
  supervisorMobile: string | null;

  @StringField({ example: 'jane@school.com', nullable: true })
  supervisorEmail: string | null;

  @DateField({ example: '2020-01-01' })
  fromDate: Date;

  @DateField({ example: '2022-12-31', nullable: true })
  toDate: Date | null;

  @BooleanField({ example: false, nullable: true })
  currentlyWorking: boolean | null;

  @BooleanField({ example: true })
  canContactEmployer: boolean;

  @StringField({ example: 'Relocation', nullable: true })
  reasonForLeaving: string | null;

  @StringField({ example: 'Taught science to grades 6-8', nullable: true })
  description: string | null;
}
