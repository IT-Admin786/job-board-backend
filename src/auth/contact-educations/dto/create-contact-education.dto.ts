import { IsEnum, Matches } from 'class-validator';

import {
  BooleanField,
  DateField,
  NameField,
  StringField,
  UuidField,
} from '@/shared/decorators';
import { EducationLevel } from '@/shared/types';

export class CreateContactEducationDto {
  @UuidField({ description: 'contact the education belongs to' })
  contactId: string;

  @StringField({
    description: 'education level',
    example: EducationLevel.UNDERGRADUATE,
    enum: EducationLevel,
  })
  @IsEnum(EducationLevel)
  educationLevel: EducationLevel;

  @NameField({
    description: 'name of the school',
    example: 'Campbell Elementary School',
  })
  nameOfSchool: string;

  @UuidField({
    description: 'school type, its name is stored as the type of school',
    optional: true,
    nullable: true,
  })
  typeOfSchoolId?: string | null;

  @StringField({
    description: 'degree',
    example: 'Bachelor of Science',
    optional: true,
    nullable: true,
  })
  degree?: string | null;

  @StringField({
    description: 'grade point average',
    example: '3.75',
    optional: true,
    nullable: true,
  })
  @Matches(/^\d{1,2}(\.\d{1,2})?$/, {
    message: 'gpa must be a number with up to 2 decimal places',
  })
  gpa?: string | null;

  @StringField({
    description: 'address of the school',
    example: 'New York, USA',
    optional: true,
    nullable: true,
  })
  address?: string | null;

  @StringField({
    description: 'state of the school',
    example: 'New York',
    optional: true,
    nullable: true,
  })
  state?: string | null;

  @DateField({
    description: 'graduation date',
    example: '2020-05-30',
    optional: true,
    nullable: true,
  })
  graduationDate?: string | null;

  @BooleanField({
    description: 'whether the contact is currently pursuing this education',
    example: false,
    optional: true,
    nullable: true,
  })
  isCurrentlyPersuing?: boolean | null;
}
