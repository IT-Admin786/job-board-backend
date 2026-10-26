import {
  BooleanField,
  DateField,
  StringField,
  UuidField,
} from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';
import { EducationLevel } from '@/shared/types';

export class ContactEducationResponseDto extends BaseResponseDto {
  @UuidField({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  contactEducationId: string;

  @UuidField({ example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590' })
  contactId: string;

  @StringField({ enum: EducationLevel, example: EducationLevel.UNDERGRADUATE })
  educationLevel: EducationLevel;

  @StringField({ example: 'Campbell Elementary School' })
  nameOfSchool: string;

  @StringField({ example: 'Public School', nullable: true })
  typeOfSchool: string | null;

  @UuidField({
    example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590',
    nullable: true,
  })
  typeOfSchoolId: string | null;

  @StringField({ example: 'Bachelor of Science', nullable: true })
  degree: string | null;

  @StringField({ example: '3.75', nullable: true })
  gpa: string | null;

  @StringField({ example: 'New York, USA', nullable: true })
  address: string | null;

  @StringField({ example: 'New York', nullable: true })
  state: string | null;

  @DateField({ example: '2020-05-30', nullable: true })
  graduationDate: Date | null;

  @BooleanField({ example: false, nullable: true })
  isCurrentlyPersuing: boolean | null;
}
