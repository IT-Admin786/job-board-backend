import { IsEnum, IsNumberString } from 'class-validator';

import {
  BooleanField,
  DateField,
  NameField,
  StringField,
  UuidField,
} from '@/shared/decorators';
import { EducationLevel } from '@/shared/types';

export class CreateContactEducationDto {
  @StringField({
    description: 'Education level',
    example: EducationLevel.GRADUATE,
    enum: EducationLevel,
  })
  @IsEnum(EducationLevel)
  educationLevel: EducationLevel;

  @NameField({
    description: 'Name of the school',
    example: 'Campbell Elementary School',
    maxLength: 255,
  })
  nameOfSchool: string;

  @UuidField({
    description: 'School id, when the school exists in the system',
    example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590',
    optional: true,
  })
  schoolId?: string;

  @StringField({
    description: 'Type of school',
    example: 'Public',
    optional: true,
  })
  typeOfSchool?: string;

  @UuidField({
    description: 'School type id',
    example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590',
    optional: true,
  })
  typeOfSchoolId?: string;

  @StringField({
    description: 'Address of the school',
    example: 'New York, USA',
    optional: true,
  })
  address?: string;

  @StringField({
    description: 'State of the school',
    example: 'New York',
    optional: true,
  })
  state?: string;

  @DateField({
    description: 'Graduation date',
    example: '2020-01-01',
    optional: true,
  })
  graduationDate?: string;

  @BooleanField({
    description: 'Whether the contact is currently pursuing this education',
    example: false,
    optional: true,
  })
  isCurrentlyPersuing?: boolean;

  @StringField({
    description: 'Degree',
    example: 'Bachelor of Science',
    optional: true,
  })
  degree?: string;

  @StringField({
    description: 'GPA',
    example: '3.8',
    optional: true,
  })
  @IsNumberString()
  gpa?: string;
}
