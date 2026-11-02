import {
  ExcelLatitudeField,
  ExcelLongitudeField,
  ExcelStringField,
} from '@/shared/decorators';
import { ImportContactChildRowDto } from './import-contact-child-row.dto';

export class ImportAddressRowDto extends ImportContactChildRowDto {
  @ExcelStringField({ maxLength: 255 })
  label: string;

  @ExcelStringField({ maxLength: 255, optional: true })
  addressLine1?: string;

  @ExcelStringField({ maxLength: 255, optional: true })
  addressLine2?: string;

  @ExcelStringField({ maxLength: 100 })
  city: string;

  @ExcelStringField({ maxLength: 100 })
  state: string;

  @ExcelStringField({ maxLength: 10, optional: true })
  stateCode?: string;

  @ExcelStringField({ maxLength: 100 })
  country: string;

  @ExcelStringField({ maxLength: 3, optional: true })
  countryCode: string = 'US';

  @ExcelStringField({ maxLength: 10 })
  zipCode: string;

  @ExcelLatitudeField({ optional: true })
  latitude?: number;

  @ExcelLongitudeField({ optional: true })
  longitude?: number;
}
