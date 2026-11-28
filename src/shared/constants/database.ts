// Postgres error code raised when an INSERT/UPDATE breaks a unique index.
export const UNIQUE_VIOLATION_CODE = '23505';

export const DEFAULT_UNIQUE_VIOLATION_MESSAGE =
  'A record with the same details already exists';

// Message for each unique index, keyed by the index name Postgres reports.
// Unlisted indexes get DEFAULT_UNIQUE_VIOLATION_MESSAGE.
export const UNIQUE_CONSTRAINT_MESSAGES: Record<string, string> = {
  UQ_JOB_PROFILE_SCREENING_QUESTION_IDEAL_ANSWERS:
    'This ideal answer is already added to the screening question',
};
