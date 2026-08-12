import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

import { NameField } from '@/shared/decorators/swagger';

export class CreateMasterDto {
  @NameField({
    description: 'name of the master',
    example: 'View Jobs',
  })
  name: string;

  @ApiPropertyOptional({
    description: 'description of the master',
    example: 'Permission master for viewing jobs',
  })
  @IsOptional()
  @IsString()
  description?: string;
}
