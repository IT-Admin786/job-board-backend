import { createMock } from '@golevelup/ts-jest';
import type { SelectQueryBuilder } from 'typeorm';

import type { ContactImportColumn } from '@/common/data-imports/types';
import { ContactExportSheet } from './contact-export-sheet.export';

interface Row {
  contactId: string;
  firstName: string;
  emailType: string;
  dob: Date;
  location: { type: 'Point' };
}

const columns: ContactImportColumn[] = [
  { heading: 'contact_key', format: '' },
  { heading: 'first_name', format: '' },
  { heading: 'type', format: '' },
  { heading: 'dob', format: '' },
  { heading: 'location', format: '' },
  { heading: 'missing', format: '' },
];

const row: Row = {
  contactId: 'contact-1',
  firstName: 'Priya',
  emailType: 'work',
  dob: new Date('1990-04-03'),
  location: { type: 'Point' },
};

describe('ContactExportSheet', () => {
  const sheet = () =>
    new ContactExportSheet(columns, createMock<SelectQueryBuilder<Row>>(), {
      type: (item) => item.emailType,
    });

  it('maps a row in column order', () => {
    expect(sheet().map(row)).toEqual([
      'contact-1',
      'Priya',
      'work',
      row.dob,
      null,
      undefined,
    ]);
  });

  it('counts the rows it maps', () => {
    const contactSheet = sheet();

    contactSheet.map(row);
    contactSheet.map(row);

    expect(contactSheet.rowCount).toBe(2);
  });
});
