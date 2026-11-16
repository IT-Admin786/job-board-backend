import { UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';

// search (inherited) matches the candidate's name or email.
export class FindApplicantDocumentsDto extends BaseFilterRequestDto {
  @UuidField({
    description: 'job id',
    optional: true,
  })
  jobId?: string;
}
