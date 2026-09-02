import { StatusField, UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';
import { ActiveStatusEnum } from '@/shared/types';

export class FindStaffDto extends BaseFilterRequestDto {
  @UuidField({
    description: 'Staff role id assigned to the staff member',
    optional: true,
  })
  staffRoleId?: string;

  @StatusField({
    description: 'Status of the staff member',
    optional: true,
  })
  status?: ActiveStatusEnum;
}
