/**
 * Helpers that turn seed text into the HTML the admin portal's editor produces.
 */

// Labels the admin editor shows for each insertable job field chip
// (mirrors JOB_PLACEHOLDER_FIELDS in the admin web portal).
const JOB_FIELD_LABELS: Record<string, string> = {
  title: 'Job Title',
  status: 'Job Status',
  category: 'Job Category',
  school: 'School Name',
  address: 'Address',
  postedOn: 'Posted On',
  expiresAt: 'Expiration Date',
  noOfPositions: 'Number of Positions',
  contractType: 'Contract Type',
  minPay: 'Minimum Pay',
  maxPay: 'Maximum Pay',
  expectedHours: 'Expected Hours',
  showPayBy: 'Pay By',
  paymentCycle: 'Payment Cycle',
};

const FIELD_TOKEN_REGEX = /\{\{(\w+)\}\}/g;

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Replaces `{{field}}` tokens with the editor's FieldChip markup. */
export function toFieldChipHtml(text: string) {
  return escapeHtml(text).replace(FIELD_TOKEN_REGEX, (_, field: string) => {
    const label = JOB_FIELD_LABELS[field] ?? field;

    return `<span data-field-path="${field}" data-field-label="${label}">${label}</span>`;
  });
}

/** Replaces `{{field}}` tokens with real values. */
export function resolveFieldTokens(
  text: string,
  values: Record<string, string>,
) {
  return escapeHtml(text).replace(
    FIELD_TOKEN_REGEX,
    (_, field: string) => values[field] ?? '',
  );
}

export function toParagraphHtml(html: string) {
  return `<p>${html}</p>`;
}

export function toListHtml(items: string[]) {
  return `<ul>${items.map((item) => `<li><p>${item}</p></li>`).join('')}</ul>`;
}

/** Plain text with one item per line (as in jobs.json) to an HTML list. */
export function linesToListHtml(text: string) {
  const items = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map(escapeHtml);

  return toListHtml(items);
}

/** Joins titled HTML sections into one description, skipping empty ones. */
export function toSectionsHtml(sections: [string, string | null][]) {
  return sections
    .filter(([, html]) => html)
    .map(([heading, html]) => (heading ? `<h3>${heading}</h3>${html}` : html))
    .join('');
}
