import { UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';

export class FindJobScreeningQuestionTemplateGroupDto extends BaseFilterRequestDto {
  @UuidField({
    description: 'Filter by job profile id',
    optional: true,
  })
  jobProfileId?: string;

  @UuidField({
    description: 'Only groups that contain this screening question template',
    optional: true,
  })
  jobScreeningQuestionTemplateId?: string;
}
