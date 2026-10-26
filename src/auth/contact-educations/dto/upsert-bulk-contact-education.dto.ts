import { ApiProperty, OmitType } from '@nestjs/swagger';
import { ArrayMinSize, IsArray, ValidateNested } from 'class-validator';

import { JsonNested, UuidField } from '@/shared/decorators';
import { CreateContactEducationDto } from './create-contact-education.dto';

export class UpsertContactEducationItemDto extends OmitType(
  CreateContactEducationDto,
  ['contactId'] as const,
) {
  @UuidField({
    description:
      'id of an existing education to replace, omit it to create one',
    optional: true,
  })
  contactEducationId?: string;
}

export class UpsertManyContactEducationsDto {
  @UuidField({ description: 'contact the educations belong to' })
  contactId: string;

  @ApiProperty({ type: [UpsertContactEducationItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @JsonNested(() => UpsertContactEducationItemDto)
  educations: UpsertContactEducationItemDto[];
}
