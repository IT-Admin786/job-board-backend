import { UuidField } from '@/shared/decorators';
import { BaseAddressFilterRequestDto } from '@/shared/dto';

export class FindJobApplicationAddressDto extends BaseAddressFilterRequestDto {
  @UuidField({ description: 'job application id', optional: true })
  jobApplicationId?: string;
}
