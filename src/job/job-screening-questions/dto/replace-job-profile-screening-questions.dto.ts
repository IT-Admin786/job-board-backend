import { UuidField } from '@/shared/decorators';

export class ReplaceJobProfileScreeningQuestionsDto {
  @UuidField({
    description: 'Id of the job whose questions are replaced',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  jobId: string;

  @UuidField({
    description: 'Id of the job profile to copy the questions from',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  jobProfileId: string;
}
