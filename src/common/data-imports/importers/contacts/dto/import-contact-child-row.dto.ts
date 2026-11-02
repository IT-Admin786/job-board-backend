import { ExcelStringField } from '@/shared/decorators';
import { ExcelRowDto } from '@/shared/dto';

// A row of a sheet other than Contacts, belonging to the contact with the
// same contact_key.
export class ImportContactChildRowDto extends ExcelRowDto {
  @ExcelStringField({ maxLength: 50 })
  contactKey: string;
}
