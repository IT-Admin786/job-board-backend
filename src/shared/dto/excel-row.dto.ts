// Base class for the row DTOs of an Excel import (see WithValidation).
export class ExcelRowDto {
  // The row's number in the sheet, as Excel shows it (the heading row is 1).
  rowNumber: number;
}
