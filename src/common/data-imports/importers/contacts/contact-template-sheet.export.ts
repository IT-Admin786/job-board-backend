import type { ContactImportColumn } from '@/common/data-imports/types';
import type { WithColumnFormatting, WithHeadings } from '@/shared/types';
import { excelColumnLetter } from '@/shared/utils';

// An empty sheet of the contacts workbook: its heading row, with the
// columns that must keep leading zeros formatted as Text.
export class ContactTemplateSheet
  implements WithHeadings, WithColumnFormatting
{
  constructor(readonly columns: ContactImportColumn[]) {}

  headings() {
    return this.columns.map((column) => column.heading);
  }

  columnFormats() {
    return Object.fromEntries(
      this.columns.flatMap((column, index) =>
        column.text ? [[excelColumnLetter(index), '@']] : [],
      ),
    );
  }
}
