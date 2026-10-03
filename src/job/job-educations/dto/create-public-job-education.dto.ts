import { IsEnum } from 'class-validator';

import {
  BooleanField,
  DateField,
  NameField,
  StringField,
} from '@/shared/decorators';
import { EducationLevel } from '@/shared/types';

export class CreatePublicJobEducationDto {
  @NameField({
    example: 'Campbell Elementary School',
  })
  nameOfSchool: string;

  @StringField({
    example: EducationLevel.HIGH_SCHOOL,
  })
  @IsEnum(EducationLevel)
  educationLevel: EducationLevel;

  @NameField({
    example: 'USA',
  })
  schoolCountry: string;

  @NameField({
    example: 'Bachelor of Science',
  })
  degree: string;

  @StringField({
    example: '4.0',
    optional: true,
  })
  gpa?: string;

  @NameField({
    example: 'Maths',
    optional: true,
  })
  major?: string;

  @DateField({
    example: '2020-01-01',
    optional: true,
  })
  graduationDate?: string;

  @DateField({
    example: '2020-01-01',
  })
  attendedFrom: string;

  @DateField({
    example: '2020-01-01',
    optional: true,
  })
  attendedTo?: string;

  @BooleanField({
    example: true,
    optional: true,
  })
  isCurrentlyStudent?: boolean;
}
