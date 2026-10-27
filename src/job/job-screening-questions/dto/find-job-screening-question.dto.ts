import { UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';

export class FindJobScreeningQuestionDto extends BaseFilterRequestDto {
  @UuidField({
    description: 'Filter by job id',
    optional: true,
  })
  jobId?: string;

  @UuidField({
    description: 'Filter by job screening question type id',
    optional: true,
  })
  jobScreeningQuestionTypeId?: string;
}
