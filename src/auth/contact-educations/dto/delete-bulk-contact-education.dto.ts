import { ApiProperty } from '@nestjs/swagger';
import { ArrayMinSize, IsArray, IsUUID } from 'class-validator';

import { UuidField } from '@/shared/decorators';

export class DeleteManyContactEducationsDto {
  @UuidField({ description: 'contact the educations belong to' })
  contactId: string;

  @ApiProperty({
    type: [String],
    example: ['40d625c5-3af1-46ee-8ab9-4414825fb7c6'],
  })
  @IsArray()
  @ArrayMinSize(1)
  @IsUUID('all', { each: true })
  contactEducationIds: string[];
}
