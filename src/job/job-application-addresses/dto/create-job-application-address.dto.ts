import { UuidField } from '@/shared/decorators';
import { BaseAddressRequestWithoutLabelDto } from '@/shared/dto';

export class CreateJobApplicationAddressDto extends BaseAddressRequestWithoutLabelDto {
  @UuidField({ description: 'job application id' })
  jobApplicationId: string;
}
