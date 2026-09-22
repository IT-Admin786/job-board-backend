import { UuidField } from '@/shared/decorators';

export class UploadResumeDto {
  @UuidField({
    description: 'Job this application is for.',
  })
  jobId: string;
}
