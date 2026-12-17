import { UuidField } from '@/shared/decorators';

export class FindApplicantLocationsDto {
  @UuidField({ description: 'job id' })
  jobId: string;
}
