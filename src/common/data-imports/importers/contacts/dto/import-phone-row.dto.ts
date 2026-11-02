import { ExcelEnumField, ExcelMobileField } from '@/shared/decorators';
import { MobileTypeEnum } from '@/shared/types';
import { ImportContactChildRowDto } from './import-contact-child-row.dto';

export class ImportPhoneRowDto extends ImportContactChildRowDto {
  @ExcelMobileField()
  mobile: string;

  @ExcelEnumField(MobileTypeEnum, { optional: true })
  type: MobileTypeEnum = MobileTypeEnum.UNKNOWN;
}
