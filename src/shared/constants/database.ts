// Postgres error code raised when an INSERT/UPDATE breaks a unique index.
export const UNIQUE_VIOLATION_CODE = '23505';

export const DEFAULT_UNIQUE_VIOLATION_MESSAGE =
  'A record with the same details already exists';

// Message for each unique index, keyed by the index name Postgres reports.
// Unlisted indexes get DEFAULT_UNIQUE_VIOLATION_MESSAGE.
export const UNIQUE_CONSTRAINT_MESSAGES: Record<string, string> = {
  UQ_JOB_PROFILE_SCREENING_QUESTION_IDEAL_ANSWERS:
    'This ideal answer is already added to the screening question',
  // Reached only when another request claims the number between the
  // service's check and the insert.
  UQ_ACTIVE_MOBILE_NUMBERS_MOBILE: 'Mobile-number already exists',
  // The (contact_id, label) index of auth.contact_addresses, named by
  // TypeORM in its migration.
  IDX_95996fe15cc35ebbe9edfe5aac:
    'Address with same label already exists for this contact',
  // Reached only when another request adds the certificate between the
  // service's check and the insert.
  UQ_ACTIVE_CONTACT_CERTIFICATIONS_CONTACT_AREA_CERTIFICATE:
    'This certificate is already added for this contact',
};
