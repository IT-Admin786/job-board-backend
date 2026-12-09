export const DEFAULT_PAGE_LIMIT = 10;
export const MAX_PAGE_LIMIT = 100;

// Rows per INSERT in bulk writes, keeping each statement far below
// Postgres's limit of 65,535 parameters.
export const BULK_INSERT_CHUNK_SIZE = 500;

// Largest value a Postgres integer column holds.
export const POSTGRES_MAX_INT = 2147483647;
