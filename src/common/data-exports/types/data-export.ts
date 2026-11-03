import type { StreamableFile } from '@nestjs/common';

import type { DataTransferTypeEnum, ExcelExportCell } from '@/shared/types';

export interface DataExportResult {
  file: StreamableFile;
  // Rows of the main sheet, e.g. the contacts.
  totalRows: number;
}

export interface DataExportRequest {
  type: DataTransferTypeEnum;
  fileName: string;
  // The filters the export was made with.
  filters: object;
  staffId: string;
}

// Cells that don't come from the item's property of the same name
// (contact_key -> contactKey), by heading.
export type ContactExportCellMappers<Item> = Partial<
  Record<string, (item: Item) => ExcelExportCell>
>;
