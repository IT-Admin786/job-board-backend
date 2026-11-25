import { UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';

export class FindJobScreeningQuestionTemplateDto extends BaseFilterRequestDto {
  @UuidField({
    description: 'Filter by job screening question type id',
    optional: true,
  })
  jobScreeningQuestionTypeId?: string;
}

export class FindEmployerJobScreeningQuestionTemplateDto extends FindJobScreeningQuestionTemplateDto {
  @UuidField({
    description:
      "The employer's job the questions are being added to. Templates whose question it already has come back with isAdded true",
    optional: true,
  })
  jobId?: string;
}
