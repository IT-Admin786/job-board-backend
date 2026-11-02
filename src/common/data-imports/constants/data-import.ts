export const DATA_IMPORT_LIMITS = {
  // Only this many problem rows are stored on the import record.
  maxStoredIssues: 1000,
  // Uploads waiting in memory for their turn; more are rejected.
  maxQueuedImports: 5,
  // An import still pending or processing after this long was cut off by a
  // restart (a 3,000-contact import takes about half a minute).
  staleAfterMs: 60 * 60 * 1000,
};
