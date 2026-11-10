import type { FindOptionsWhere, Repository } from 'typeorm';

import { CandidateSeed } from '@/database/types/seed-data';
import { slugify } from '@/database/utils/slugify';

const DAY_MS = 24 * 60 * 60 * 1000;

// Reserved for fiction: example.* domains (RFC 2606) and 555-01XX numbers.
const EMAIL_DOMAINS = ['example.com', 'example.net', 'example.org'];
const DEFAULT_AREA_CODE = '555';

export const DEMO_CONTACT_PASSWORD =
  process.env.SEED_CONTACT_PASSWORD ?? 'Demo@12345';
export const DEMO_STAFF_PASSWORD =
  process.env.SEED_STAFF_PASSWORD ?? 'Staff@12345';

// Stand-in documents for seeded resumes / cover letters.
export const PLACEHOLDER_PDF_URL =
  'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf';

export function daysFromNow(days: number) {
  return new Date(Date.now() + days * DAY_MS);
}

export function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * DAY_MS);
}

export function yearsAgo(years: number, month = 8, day = 15) {
  return new Date(new Date().getFullYear() - years, month - 1, day);
}

export function fullName(person: { firstName: string; lastName: string }) {
  return `${person.firstName} ${person.lastName}`;
}

function emailLocalPart(firstName: string, lastName: string) {
  return `${firstName}.${lastName}`.toLowerCase().replace(/[^a-z.]/g, '');
}

/** Email of the n-th CandidateSeed. */
export function buildCandidateEmail(candidate: CandidateSeed, index: number) {
  const domain = EMAIL_DOMAINS[index % EMAIL_DOMAINS.length];

  return `${emailLocalPart(candidate.firstName, candidate.lastName)}@${domain}`;
}

/** Email for a fictional reference / supervisor person. */
export function buildPersonEmail(person: {
  firstName: string;
  lastName: string;
}) {
  return `${emailLocalPart(person.firstName, person.lastName)}@example.org`;
}

/** 10-digit fictional US number: <area code> 555-01<nn>. */
export function buildFictionalMobile(
  areaCode: string | undefined,
  lineSuffix: number,
) {
  return `${areaCode ?? DEFAULT_AREA_CODE}55501${String(lineSuffix % 100).padStart(2, '0')}`;
}

/** Strips a +1 country code so school phone numbers fit 10-digit columns. */
export function toTenDigitMobile(value: string | null) {
  if (!value) {
    return null;
  }

  return value.replace(/\D/g, '').slice(-10);
}

/** Placeholder logo for a school: initials on a colour picked from its name. */
export function buildLogoUrl(name: string) {
  const palette = [
    '1e3a8a',
    '0f766e',
    '7c2d12',
    '4c1d95',
    '065f46',
    '9d174d',
    '1d4ed8',
    'b45309',
  ];
  const hash = [...name].reduce((sum, char) => sum + char.charCodeAt(0), 0);

  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&size=256&bold=true&color=ffffff&background=${palette[hash % palette.length]}`;
}

export function buildPlaceholderImageUrl(
  seed: string,
  width: number,
  height: number,
) {
  return `https://picsum.photos/seed/${slugify(seed)}/${width}/${height}`;
}

export async function buildUniqueSlug<T extends { slug: string }>(
  repository: Repository<T>,
  value: string,
) {
  const baseSlug = slugify(value);
  let slug = baseSlug;
  let suffix = 1;

  while (
    await repository.findOne({
      where: { slug } as FindOptionsWhere<T>,
      withDeleted: true,
    })
  ) {
    suffix += 1;
    slug = `${baseSlug}-${suffix}`;
  }

  return slug;
}
