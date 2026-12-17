import { NumberField, StringField } from '@/shared/decorators';

export class ApplicantLocationResponseDto {
  @StringField({
    description: 'city; usable as the location filter value',
    example: 'Austin',
  })
  city: string;

  @NumberField({
    description: 'number of applicants from this city',
    example: 3,
  })
  count: number;
}
