import { UuidField } from '@/shared/decorators';

export class CreateJobScreeningQuestionTemplateGroupItemDto {
  @UuidField({
    description: 'Id of the screening question template group',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  jobScreeningQuestionTemplateGroupId: string;

  @UuidField({
    description:
      'Id of the screening question template to add to the group. It must belong to the job profile of the group',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  jobScreeningQuestionTemplateId: string;
}
