import type { ClassConstructor } from 'class-transformer';

import type { ExcelRowDto } from '@/shared/dto';
import type {
  ExcelRowFailure,
  SkipsOnFailure,
  ToCollection,
  WithHeadingRow,
  WithMaxRows,
  WithValidation,
} from '@/shared/types';
import { CONTACT_IMPORT_LIMITS } from './constants';

// One sheet of the contacts workbook: each row is validated against
// `rowDto`; the valid rows and the failures of the others are kept for
// ContactsImporter.
export class ContactSheetImport<Row extends ExcelRowDto>
  implements
    WithHeadingRow,
    WithValidation<Row>,
    SkipsOnFailure,
    WithMaxRows,
    ToCollection<Row>
{
  rows: Row[] = [];
  failures: ExcelRowFailure[] = [];

  constructor(
    readonly name: string,
    private readonly dto: ClassConstructor<Row>,
    private readonly rowLimit = CONTACT_IMPORT_LIMITS.maxRowsPerSheet,
  ) {}

  headingRow() {
    return 1;
  }

  rowDto() {
    return this.dto;
  }

  onFailure(...failures: ExcelRowFailure[]) {
    this.failures.push(...failures);
  }

  maxRows() {
    return this.rowLimit;
  }

  collection(rows: Row[]) {
    this.rows = rows;
  }
}
