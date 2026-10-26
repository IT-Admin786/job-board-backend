import { ApiProperty, OmitType } from '@nestjs/swagger';
import { ArrayMinSize, IsArray, ValidateNested } from 'class-validator';

import { JsonNested, UuidField } from '@/shared/decorators';
import { CreateContactCertificationDto } from './create-contact-certification.dto';

export class UpsertContactCertificationItemDto extends OmitType(
  CreateContactCertificationDto,
  ['contactId'] as const,
) {
  @UuidField({
    description:
      'id of an existing certification to replace, omit it to create one',
    optional: true,
  })
  contactCertificationId?: string;
}

export class UpsertManyContactCertificationsDto {
  @UuidField({ description: 'contact the certifications belong to' })
  contactId: string;

  @ApiProperty({ type: [UpsertContactCertificationItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @JsonNested(() => UpsertContactCertificationItemDto)
  certifications: UpsertContactCertificationItemDto[];
}
