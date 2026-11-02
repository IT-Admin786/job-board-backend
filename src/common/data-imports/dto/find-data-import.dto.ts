import { IsEnum } from 'class-validator';

import { StringField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';
import { DataTransferStatusEnum, DataTransferTypeEnum } from '@/shared/types';

export class FindDataImportDto extends BaseFilterRequestDto {
  @StringField({
    description: 'only imports of this type are returned',
    enum: DataTransferTypeEnum,
    example: DataTransferTypeEnum.CONTACTS,
    optional: true,
  })
  @IsEnum(DataTransferTypeEnum)
  type?: DataTransferTypeEnum;

  @StringField({
    description: 'only imports with this status are returned',
    enum: DataTransferStatusEnum,
    example: DataTransferStatusEnum.PENDING,
    optional: true,
  })
  @IsEnum(DataTransferStatusEnum)
  status?: DataTransferStatusEnum;
}
