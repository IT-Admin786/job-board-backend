// A contact's email or mobile number, as far as choosing its primary goes.
export type PrimaryCandidate = {
  contactId: string;
  isPrimary: boolean;
  verifiedAt: Date | null;
  createdAt: Date;
};

// The row each contact's primary should be, from its active rows:
//   1. the current primary, when it is verified
//   2. else the most recently verified row
//   3. else the current (unverified) primary
//   4. else the oldest row
// So a newly verified row only becomes primary when the contact has no
// verified primary yet.
export function pickPrimaries<Row extends PrimaryCandidate>(
  rows: Row[],
): Map<string, Row> {
  const primaries = new Map<string, Row>();

  for (const row of rows) {
    const current = primaries.get(row.contactId);
    if (!current || isBetterPrimary(row, current)) {
      primaries.set(row.contactId, row);
    }
  }

  return primaries;
}

function isBetterPrimary(row: PrimaryCandidate, other: PrimaryCandidate) {
  const verified = row.verifiedAt !== null;
  const otherVerified = other.verifiedAt !== null;

  if (verified !== otherVerified) return verified;
  if (row.isPrimary !== other.isPrimary) return row.isPrimary;
  if (verified) return row.verifiedAt! > other.verifiedAt!;

  return row.createdAt < other.createdAt;
}
