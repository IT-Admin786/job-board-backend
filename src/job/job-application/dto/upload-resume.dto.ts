import { BooleanField, UuidField } from '@/shared/decorators';

export class UploadResumeDto {
  @UuidField({
    description: 'Job this application is for.',
  })
  jobId: string;

  @BooleanField({
    description:
      "Parse the logged-in candidate's active profile resume instead of an uploaded file",
    example: true,
    optional: true,
  })
  useProfileResume?: boolean;
}
