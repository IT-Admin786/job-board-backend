import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNumber, IsOptional } from 'class-validator';

import { BaseFilterRequestDto } from '@/shared/dto';
import { ActiveStatusEnum } from '@/shared/types';

export class FindStaffRoleDto extends BaseFilterRequestDto {
  @ApiPropertyOptional({
    description: 'Priority of the staff role',
  })
  @IsNumber()
  @IsOptional()
  priority?: number;

  @ApiPropertyOptional({
    description: 'Status of the staff role',
  })
  @IsEnum(ActiveStatusEnum)
  @IsOptional()
  status?: ActiveStatusEnum;
}
