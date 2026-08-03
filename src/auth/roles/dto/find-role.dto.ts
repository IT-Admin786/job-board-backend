import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNumber, IsOptional } from 'class-validator';

import { BaseFilterRequestDto } from '@/shared/dto';
import { ActiveStatusEnum } from '@/shared/types';

export class FindRoleDto extends BaseFilterRequestDto {
  @ApiPropertyOptional({
    description: 'Priority of the role',
  })
  @IsNumber()
  @IsOptional()
  priority?: number;

  @ApiPropertyOptional({
    description: 'Deactivated status of the role',
  })
  @IsEnum(ActiveStatusEnum)
  @IsOptional()
  deactivated?: ActiveStatusEnum;
}
