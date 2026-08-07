import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsUUID } from 'class-validator';

import { BaseFilterRequestDto } from '@/shared/dto';
import { ActiveStatusEnum, GenderEnum } from '@/shared/types';

export class FindContactDto extends BaseFilterRequestDto {
  @ApiPropertyOptional({
    description: 'Role id assigned to the contact',
  })
  @IsOptional()
  @IsUUID()
  roleId?: string;

  @ApiPropertyOptional({
    description: 'Gender of the contact',
    enum: GenderEnum,
  })
  @IsOptional()
  @IsEnum(GenderEnum)
  gender?: GenderEnum;

  @ApiPropertyOptional({
    description: 'Deactivated status of the contact',
    enum: ActiveStatusEnum,
  })
  @IsOptional()
  @IsEnum(ActiveStatusEnum)
  deactivated?: ActiveStatusEnum;
}
