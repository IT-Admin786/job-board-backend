import { NumberField, StatusField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';
import { ActiveStatusEnum } from '@/shared/types';

export class FindStaffRoleDto extends BaseFilterRequestDto {
  @NumberField({
    description: 'Priority of the staff role',
    optional: true,
  })
  priority?: number;

  @StatusField({
    description: 'Status of the staff role',
    optional: true,
  })
  status?: ActiveStatusEnum;
}
