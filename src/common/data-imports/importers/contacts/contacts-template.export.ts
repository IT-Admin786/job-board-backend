import type { ContactImportSheetKey } from '@/common/data-imports/types';
import type { WithMultipleSheets } from '@/shared/types';
import {
  CONTACT_IMPORT_COLUMNS,
  CONTACT_IMPORT_INSTRUCTIONS_SHEET,
  CONTACT_IMPORT_SHEETS,
} from './constants';
import { ContactImportInstructionsSheet } from './contact-import-instructions-sheet.export';
import { ContactTemplateSheet } from './contact-template-sheet.export';

// The empty contacts workbook to fill in and upload:
//
//   return this.excelService.download(new ContactsTemplateExport(), CONTACT_IMPORT_TEMPLATE_FILE_NAME);
export class ContactsTemplateExport implements WithMultipleSheets {
  sheets() {
    const sheetKeys = Object.keys(
      CONTACT_IMPORT_SHEETS,
    ) as ContactImportSheetKey[];

    return {
      ...Object.fromEntries(
        sheetKeys.map((key) => [
          CONTACT_IMPORT_SHEETS[key],
          new ContactTemplateSheet(CONTACT_IMPORT_COLUMNS[key]),
        ]),
      ),
      [CONTACT_IMPORT_INSTRUCTIONS_SHEET]: new ContactImportInstructionsSheet(),
    };
  }
}
