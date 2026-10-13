import { StringField, UuidField } from '@/shared/decorators';
import { BaseAddressWithoutLabelResponseDto } from '@/shared/dto';

export class JobApplicationAddressResponseDto extends BaseAddressWithoutLabelResponseDto {
  @UuidField({})
  jobApplicationAddressId: string;

  @StringField({})
  jobApplicationId: string;
}
