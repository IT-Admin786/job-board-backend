import { PartialType, PickType } from '@nestjs/swagger';

import { StringField } from '@/shared/decorators';
import { CreateJobApplicationDto } from './create-job-application.dto';

// Only the fields the web portal's apply form sends. The resume and cover
// letter come as uploaded files, never from profile documents.
export class UpdatePublicJobApplicationDto extends PartialType(
  PickType(CreateJobApplicationDto, [
    'firstName',
    'lastName',
    'email',
    'primaryMobile',
    'linkedinUrl',
    'gender',
    'address',
    'educations',
    'employmentHistories',
    'certifications',
  ] as const),
  // An omitted field is kept; an explicit null is validated, so rejected.
  { skipNullProperties: false },
) {
  @StringField({
    description: 'Token required to update the application',
  })
  token: string;
}
