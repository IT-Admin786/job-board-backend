import type { ClassConstructor } from 'class-transformer';

import type { ExcelRowDto } from '@/shared/dto';
import type {
  ExcelHeadedRow,
  ExcelRowFailure,
  SkipsOnFailure,
  ToCollection,
  WithHeadedRows,
  WithHeadingRow,
  WithMaxRows,
  WithValidation,
} from '@/shared/types';
import { CONTACT_IMPORT_LIMITS } from './constants';

// One sheet of the contacts workbook: each row is validated against
// `rowDto`; the valid rows and the failures of the others are kept for
// ContactsImporter, and every row as it was read for its result files.
export class ContactSheetImport<Row extends ExcelRowDto>
  implements
    WithHeadingRow,
    WithHeadedRows,
    WithValidation<Row>,
    SkipsOnFailure,
    WithMaxRows,
    ToCollection<Row>
{
  rows: Row[] = [];
  failures: ExcelRowFailure[] = [];
  headed: ExcelHeadedRow[] = [];

  constructor(
    readonly name: string,
    private readonly dto: ClassConstructor<Row>,
    private readonly rowLimit = CONTACT_IMPORT_LIMITS.maxRowsPerSheet,
  ) {}

  headingRow() {
    return 1;
  }

  headedRows(rows: ExcelHeadedRow[]) {
    this.headed = rows;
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
