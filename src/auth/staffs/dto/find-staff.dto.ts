import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsUUID } from 'class-validator';

import { BaseFilterRequestDto } from '@/shared/dto';
import { ActiveStatusEnum } from '@/shared/types';

export class FindStaffDto extends BaseFilterRequestDto {
  @ApiPropertyOptional({
    description: 'Staff role id assigned to the staff member',
  })
  @IsOptional()
  @IsUUID()
  staffRoleId?: string;

  @ApiPropertyOptional({
    description: 'Status of the staff member',
    enum: ActiveStatusEnum,
  })
  @IsOptional()
  @IsEnum(ActiveStatusEnum)
  status?: ActiveStatusEnum;
}
