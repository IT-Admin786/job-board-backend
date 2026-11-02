export const DEFAULT_PAGE_LIMIT = 10;
export const MAX_PAGE_LIMIT = 100;

// Rows per INSERT in bulk writes, keeping each statement far below
// Postgres's limit of 65,535 parameters.
export const BULK_INSERT_CHUNK_SIZE = 500;
