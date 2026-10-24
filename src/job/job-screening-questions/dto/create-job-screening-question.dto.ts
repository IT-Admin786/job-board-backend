import { BooleanField, StringField, UuidField } from '@/shared/decorators';

export class CreateJobScreeningQuestionDto {
  @UuidField({
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  jobId: string;

  @UuidField({
    example: '123e4567-e89b-12d3-a456-426614174000',
    optional: true,
  })
  jobScreeningQuestionTypeId?: string;

  @StringField({
    example: 'Are you comfortable working weekends?',
    optional: true,
  })
  customQuestion?: string;

  @StringField({
    example: 'boolean',
    optional: true,
  })
  customQuestionInputType?: string;

  @BooleanField({
    example: false,
    optional: true,
  })
  dealBreaker?: boolean;

  @BooleanField({
    example: true,
    optional: true,
  })
  isRequired?: boolean;
}
