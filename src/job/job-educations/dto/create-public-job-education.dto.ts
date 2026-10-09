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

  @StringField({
    example: 'New York, USA',
    optional: true,
  })
  address: string | null;

  @NameField({
    example: 'Bachelor of Science',
  })
  degree: string;

  @StringField({
    example: '4.0',
    optional: true,
  })
  gpa?: string;

  @DateField({
    example: '2020-01-01',
  })
  graduationDate: Date;

  @BooleanField({
    example: true,
    optional: true,
  })
  isCurrentlyPersuing?: boolean;
}
