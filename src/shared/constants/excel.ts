import type { ExcelReadLimits } from '@/shared/types';

export const XLSX_MIME_TYPE =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export const EXCEL_READ_LIMITS: ExcelReadLimits = {
  // LibreOffice files unzip to ~8x their size; 3,000 contacts ~ 28 MB.
  maxUnzippedBytes: 40 * 1024 * 1024,
  maxZipEntries: 200,
  timeoutMs: 60_000,
};

// Rows validated between two pauses that let other requests run.
export const EXCEL_VALIDATION_CHUNK_SIZE = 500;

// Accepted upload types for .xlsx files. LibreOffice writes
// [Content_Types].xml last, so magic-number detection reports its files as a
// plain zip; that the zip really is a workbook is checked when it is read.
export const EXCEL_MIME_TYPES = [XLSX_MIME_TYPE, 'application/zip'];

export const CSV_MIME_TYPE = 'text/csv';

// Accepted upload types for .csv files. Text files have no magic number, so
// the upload pipe checks the type the browser declares; on Windows machines
// with Excel installed, browsers declare .csv files as
// application/vnd.ms-excel.
export const CSV_MIME_TYPES = [
  CSV_MIME_TYPE,
  'text/plain',
  'application/vnd.ms-excel',
];

// Parts every .xlsx has. Checked here rather than by MIME type: LibreOffice
// writes [Content_Types].xml last, so magic-number detection only sees a zip.
export const REQUIRED_PARTS = ['[Content_Types].xml', 'xl/workbook.xml'];
// Macro-enabled workbooks (.xlsm) are refused.
export const MACRO_PART = 'xl/vbaProject.bin';
// The file is fed to the unzipper in small chunks, so no single step can
// inflate more than ~1,000x this much (deflate's maximum ratio) before the
// size limit below gets a chance to stop it.
export const CHUNK_SIZE = 16 * 1024;

export const EXCEL_WRITE_LIMITS = {
  // Rows per exported file, all sheets together. Larger exports should be
  // narrowed with filters.
  maxRows: 25_000,
  timeoutMs: 60_000,
};

// Rows loaded per query by FromQuery, and rows mapped between two pauses
// that let other requests run.
export const EXCEL_EXPORT_CHUNK_SIZE = 1000;

// Format of date cells in exported columns without their own format.
export const EXCEL_DEFAULT_DATE_FORMAT = 'yyyy-mm-dd';
