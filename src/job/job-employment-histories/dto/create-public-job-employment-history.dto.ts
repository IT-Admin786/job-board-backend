import {
  BooleanField,
  DateField,
  NameField,
  StringField,
} from '@/shared/decorators';

export class CreatePublicJobEmploymentHistoryDto {
  @NameField({
    example: 'School Name',
  })
  schoolName: string;

  @NameField({
    example: 'Title',
  })
  title: string;

  @StringField({
    example: 'Increased load speeds to sub seconds',
    optional: true,
  })
  description?: string;

  @DateField({
    example: '2022-01-01',
  })
  fromDate: Date;

  @DateField({
    example: '2022-01-02',
  })
  toDate?: Date;

  @BooleanField({
    example: true,
  })
  currentlyWorking?: boolean;
}
