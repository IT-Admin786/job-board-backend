import { BooleanQueryField, UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';
import { BooleanStatusEnum } from '@/shared/types';

export class FindSessionDto extends BaseFilterRequestDto {
  @UuidField({
    description: 'contact id assigned to the session',
    optional: true,
  })
  contactId?: string;

  @BooleanQueryField({
    description: 'revoked',
  })
  revoked?: BooleanStatusEnum;
}
