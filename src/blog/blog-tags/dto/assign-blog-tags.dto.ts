import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsUUID,
} from 'class-validator';

export class AssignBlogTagsDto {
  @ApiProperty({
    description: 'ids of active tags to assign to the blog',
    type: [String],
    example: ['3f1c2a8e-5b7d-4e2f-9a6c-1d8e4b7a2c90'],
  })
  @IsArray()
  @IsUUID(undefined, { each: true })
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ArrayUnique()
  tagIds: string[];
}
