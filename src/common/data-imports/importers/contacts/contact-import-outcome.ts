// What happened to each row of a contacts file, by sheet name and Excel row
// number: the contact it was imported for, or why it was not imported. A
// row has one or the other.
export class ContactImportOutcome {
  private readonly importedRows = new Map<string, Map<number, string>>();
  private readonly failedRows = new Map<string, Map<number, string[]>>();

  imported(sheet: string, row: number, contactId: string) {
    this.rowsOf(this.importedRows, sheet).set(row, contactId);
  }

  // A row can fail for more than one reason, e.g. two invalid cells.
  failed(sheet: string, row: number, message: string) {
    const rows = this.rowsOf(this.failedRows, sheet);
    rows.set(row, [...(rows.get(row) ?? []), message]);
  }

  // The contact the row was imported for; undefined when it was not.
  contactIdOf(sheet: string, row: number) {
    return this.importedRows.get(sheet)?.get(row);
  }

  // Why the row was not imported; undefined when it was.
  errorsOf(sheet: string, row: number) {
    return this.failedRows.get(sheet)?.get(row);
  }

  private rowsOf<Value>(
    sheets: Map<string, Map<number, Value>>,
    sheet: string,
  ) {
    let rows = sheets.get(sheet);
    if (!rows) {
      rows = new Map();
      sheets.set(sheet, rows);
    }
    return rows;
  }
}
