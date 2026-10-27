import { ApiProperty, OmitType } from '@nestjs/swagger';
import { ArrayMinSize, IsArray, ValidateNested } from 'class-validator';

import { JsonNested, UuidField } from '@/shared/decorators';
import { CreateContactEmploymentHistoryDto } from './create-contact-employment-history.dto';

export class UpsertContactEmploymentHistoryItemDto extends OmitType(
  CreateContactEmploymentHistoryDto,
  ['contactId'] as const,
) {
  @UuidField({
    description:
      'id of an existing employment history to replace, omit it to create one',
    optional: true,
  })
  contactEmploymentHistoryId?: string;
}

export class UpsertManyContactEmploymentHistoriesDto {
  @UuidField({ description: 'contact the employment histories belong to' })
  contactId: string;

  @ApiProperty({ type: [UpsertContactEmploymentHistoryItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @JsonNested(() => UpsertContactEmploymentHistoryItemDto)
  employmentHistories: UpsertContactEmploymentHistoryItemDto[];
}
