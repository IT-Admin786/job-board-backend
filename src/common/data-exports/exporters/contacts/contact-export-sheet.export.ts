import type { ObjectLiteral, SelectQueryBuilder } from 'typeorm';

import type { ContactExportCellMappers } from '@/common/data-exports/types';
import { ContactTemplateSheet } from '@/common/data-imports/importers';
import type { ContactImportColumn } from '@/common/data-imports/types';
import type { ExcelExportCell, FromQuery, WithMapping } from '@/shared/types';
import { toCamelCase } from '@/shared/utils';

// A sheet of the contacts workbook filled from `query`, with the same
// columns as the import template so the file can be edited and imported
// again. contact_key is the contact's id.
export class ContactExportSheet<
  Item extends ObjectLiteral & { contactId: string },
>
  extends ContactTemplateSheet
  implements FromQuery<Item>, WithMapping<Item>
{
  rowCount = 0;

  constructor(
    columns: ContactImportColumn[],
    private readonly itemsQuery: SelectQueryBuilder<Item>,
    private readonly cellMappers: ContactExportCellMappers<Item> = {},
  ) {
    super(columns);
  }

  query() {
    return this.itemsQuery;
  }

  map(item: Item): ExcelExportCell[] {
    this.rowCount++;

    return this.columns.map(({ heading }) => {
      if (heading === 'contact_key') return item.contactId;

      const mapCell = this.cellMappers[heading];
      return mapCell ? mapCell(item) : toExportCell(item[toCamelCase(heading)]);
    });
  }
}

function toExportCell(value: unknown): ExcelExportCell {
  if (
    value === null ||
    value === undefined ||
    value instanceof Date ||
    ['string', 'number', 'boolean'].includes(typeof value)
  ) {
    return value as ExcelExportCell;
  }

  return null;
}
