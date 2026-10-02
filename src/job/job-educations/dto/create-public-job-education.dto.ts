import { IsEnum } from 'class-validator';

import {
  BooleanField,
  DateField,
  NameField,
  NumberField,
  StringField,
} from '@/shared/decorators';
import { EducationLevel } from '@/shared/types';

export class CreatePublicJobEducationDto {
  @NameField({
    example: 'Campbell Elementary School',
  })
  schoolName: string;

  @StringField({
    example: EducationLevel.HIGH_SCHOOL,
  })
  @IsEnum(EducationLevel)
  schoolLevel: EducationLevel;

  @NameField({
    example: 'USA',
  })
  schoolCountry: string;

  @NameField({
    example: 'Bachelor of Science',
  })
  degree: string;

  @NumberField({
    example: 4.0,
    optional: true,
  })
  gpa?: number;

  @NameField({
    example: 'Maths',
    optional: true,
  })
  major?: string;

  @DateField({
    example: '2020-01-01',
  })
  graduationDate: Date;

  @DateField({
    example: '2020-01-01',
  })
  attendedFrom: Date;

  @DateField({
    example: '2020-01-01',
    optional: true,
  })
  attendedTo?: Date;

  @BooleanField({
    example: true,
    optional: true,
  })
  isCurrentlyStudent?: boolean;
}
