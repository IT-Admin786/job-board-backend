import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { BaseFilterRequestDto } from '@/shared/dto';
import { ContactDocumentTypeEnum } from '@/shared/types';

// search (inherited) matches the file name.
export class FindContactDocumentDto extends BaseFilterRequestDto {
  @ApiPropertyOptional({
    description: 'document type filter; defaults to all types',
    enum: ContactDocumentTypeEnum,
  })
  @IsOptional()
  @IsEnum(ContactDocumentTypeEnum)
  type?: ContactDocumentTypeEnum;
}
