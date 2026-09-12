import { Injectable } from '@nestjs/common';

import { ParsedResumeFields } from '@/job/job-application/types';
import { GenderEnum } from '@/shared/types';

const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const PHONE_REGEX =
  /(\+\d{1,3}[\s.-]?)?(\(\d{2,4}\)[\s.-]?|\d{2,4}[\s.-])?\d{3,4}[\s.-]?\d{3,4}/g;
const SSN_SHAPE_REGEX = /^\d{3}-\d{2}-\d{4}$/;
// e.g. "2021-2023" or "2021 - 2023" in a work-experience date range — never a
// phone number, even though it's numerically shaped like one.
const YEAR_RANGE_REGEX = /^(\d{4})\s*[-–]\s*(\d{4})$/;
// Only used with .test() below (no matchAll), so no "g" flag — a global flag
// would carry lastIndex state across calls and produce inconsistent results.
const URL_REGEX = /https?:\/\/[^\s,;()<>]+/i;
const YEARS_EXPERIENCE_REGEX =
  /(\d{1,2})\+?\s*(?:years|yrs)\.?\s*(?:of\s+)?experience/i;
// Explicit "First Name:"/"Last Name:" labels take priority over the bare-line
// heuristic below — resumes that use an application-form layout (rather than
// a plain name line) would otherwise never populate these fields.
const FIRST_NAME_LABEL_REGEX =
  /(?:^|\s)first\s*name\s*[:-]\s*([A-Za-z][A-Za-z'.-]*)/i;
const LAST_NAME_LABEL_REGEX =
  /(?:^|\s)last\s*name\s*[:-]\s*([A-Za-z][A-Za-z'.-]*)/i;
// A bare line consisting of just one of these (e.g. a document title or
// section header) must never be mistaken for a candidate's name by the
// heuristic fallback.
const RESUME_HEADER_PHRASES = new Set([
  'resume',
  'cv',
  'curriculum vitae',
  'biodata',
  'bio data',
  'profile',
  'personal profile',
  'summary',
  'objective',
  'about',
  'about me',
  'contact',
  'contact information',
  'contact details',
  'contact info',
  'personal information',
  'personal details',
]);
// gender/dob are only ever read from an explicit, labeled line like these —
// never inferred from a name, photo, or any other circumstantial cue.
const GENDER_LABEL_REGEX =
  /(?:^|\s)(?:gender|sex)\s*[:-]\s*([A-Za-z][A-Za-z\s-]*)/i;
const DOB_LABEL_REGEX =
  /(?:date\s*of\s*birth|d\.?\s*o\.?\s*b\.?|birth\s*date)\s*[:-]?\s*([^\n]+)/i;
const MONTH_NAMES = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];
// Common resume section headers — used only so the name-detection heuristic
// never mistakes one of these (appearing as a bare line) for a candidate's
// name.
const SECTION_HEADER_NAMES = [
  'skills',
  'technical skills',
  'core skills',
  'key skills',
  'core competencies',
  'personal skills',
  'tool experience',
  'functional experience',
  'technologies',
  'summary',
  'professional summary',
  'objective',
  'profile',
  'experience',
  'work experience',
  'employment history',
  'professional experience',
  'education',
  'academic background',
  'certifications',
  'certificates',
  'licenses',
  'languages',
  'projects',
  'references',
];
const MAX_PARSE_INPUT_LENGTH = 200_000;

@Injectable()
export class ResumeParserService {
  parse(rawText: string): ParsedResumeFields {
    const text = rawText
      .slice(0, MAX_PARSE_INPUT_LENGTH)
      .replace(/\r\n/g, '\n');
    const lines = text.split('\n').map((line) => line.trim());
    const nonEmptyLines = lines.filter((line) => line.length > 0);

    const { firstName, middleName, lastName } = this.extractName(nonEmptyLines);
    const [primaryMobile, alternateMobile] = this.extractPhones(text);

    return {
      firstName,
      middleName,
      lastName,
      email: this.extractEmail(text),
      primaryMobile: primaryMobile ?? null,
      alternateMobile: alternateMobile ?? null,
      yearsOfExperience: this.extractYearsOfExperience(text),
      gender: this.extractGender(nonEmptyLines),
      dob: this.extractDob(nonEmptyLines),
    };
  }

  buildEmptyResult(): ParsedResumeFields {
    return {
      firstName: null,
      middleName: null,
      lastName: null,
      email: null,
      primaryMobile: null,
      alternateMobile: null,
      yearsOfExperience: null,
      gender: null,
      dob: null,
    };
  }

  private extractEmail(text: string): string | null {
    const match = EMAIL_REGEX.exec(text);
    return match ? match[0].toLowerCase() : null;
  }

  private extractPhones(text: string): string[] {
    const matches = Array.from(text.matchAll(PHONE_REGEX)).filter((match) =>
      this.looksLikePhoneNumber(match[0].trim()),
    );

    const seenDigits = new Set<string>();
    const unique: string[] = [];
    for (const match of matches) {
      // Strip any "+<country code>" prefix (captured in group 1) so the
      // number stays a clean national number, matching JobApplicationEntity's
      // primaryMobile/alternateMobile columns — this feature doesn't track
      // country codes separately.
      const countryCodePrefix = match[1];
      const countryCodeDigits = countryCodePrefix
        ? countryCodePrefix.replace(/\D/g, '')
        : '';
      const digits = match[0]
        .replace(/\D/g, '')
        .slice(countryCodeDigits.length);

      if (seenDigits.has(digits)) continue;
      seenDigits.add(digits);
      unique.push(digits);
    }

    return unique.slice(0, 2);
  }

  private looksLikePhoneNumber(value: string): boolean {
    // Never treat an SSN-shaped value (###-##-####) as a phone number.
    if (SSN_SHAPE_REGEX.test(value)) return false;

    // Never treat a plausible year range (e.g. a work-experience date span)
    // as a phone number.
    const yearRangeMatch = YEAR_RANGE_REGEX.exec(value);
    if (yearRangeMatch) {
      const [, first, second] = yearRangeMatch;
      const isPlausibleYear = (year: string) =>
        +year >= 1900 && +year <= new Date().getFullYear() + 1;
      if (isPlausibleYear(first) && isPlausibleYear(second)) return false;
    }

    const digitsOnly = value.replace(/\D/g, '');
    if (digitsOnly.length < 7 || digitsOnly.length > 15) return false;

    // A bare run of digits with no separators/parens/plus is ambiguous with
    // other numeric identifiers (bank accounts, card numbers), so only accept
    // it when it matches a plausible NANP-style phone length.
    const isBareDigits = digitsOnly === value;
    if (isBareDigits && digitsOnly.length !== 10 && digitsOnly.length !== 11) {
      return false;
    }

    return true;
  }

  private extractName(lines: string[]): {
    firstName: string | null;
    middleName: string | null;
    lastName: string | null;
  } {
    const labeledFirstName = this.extractFirstMatch(
      lines,
      FIRST_NAME_LABEL_REGEX,
    );
    const labeledLastName = this.extractFirstMatch(
      lines,
      LAST_NAME_LABEL_REGEX,
    );
    if (labeledFirstName || labeledLastName) {
      return {
        firstName: labeledFirstName,
        middleName: null,
        lastName: labeledLastName,
      };
    }

    const candidate = lines
      .slice(0, 5)
      .find((line) => this.looksLikeName(line));
    if (!candidate) {
      return { firstName: null, middleName: null, lastName: null };
    }

    const tokens = candidate.split(/\s+/).filter(Boolean);
    const firstName = tokens[0] ?? null;
    const lastName = tokens.length > 1 ? tokens[tokens.length - 1] : null;
    const middleName = tokens.length > 2 ? tokens.slice(1, -1).join(' ') : null;

    return { firstName, middleName, lastName };
  }

  private extractFirstMatch(lines: string[], regex: RegExp): string | null {
    for (const line of lines) {
      const match = regex.exec(line);
      if (match) return match[1].trim();
    }
    return null;
  }

  private looksLikeName(line: string): boolean {
    if (!line || line.includes('@')) return false;
    if (/\d/.test(line)) return false;
    if (URL_REGEX.test(line)) return false;

    const normalized = line
      .toLowerCase()
      .replace(/[^a-z\s]/g, '')
      .trim();
    if (RESUME_HEADER_PHRASES.has(normalized)) return false;
    if (SECTION_HEADER_NAMES.includes(normalized)) return false;

    const words = line.split(/\s+/).filter(Boolean);
    if (words.length < 1 || words.length > 4) return false;

    return words.every((word) => /^[A-Za-z][A-Za-z'.-]*$/.test(word));
  }

  private extractYearsOfExperience(text: string): number | null {
    const match = YEARS_EXPERIENCE_REGEX.exec(text);
    if (!match) return null;

    const years = parseInt(match[1], 10);
    return Number.isFinite(years) ? years : null;
  }

  /** Only matches an explicit "Gender:"/"Sex:" label — never inferred from a name or any other cue. */
  private extractGender(lines: string[]): GenderEnum | null {
    for (const line of lines) {
      const match = GENDER_LABEL_REGEX.exec(line);
      if (!match) continue;

      const value = match[1]
        .trim()
        .replace(/[.,;].*$/, '')
        .toLowerCase();
      if (/^m(ale)?$/.test(value)) return GenderEnum.MALE;
      if (/^f(emale)?$/.test(value)) return GenderEnum.FEMALE;
      if (
        /^(prefer not to say|rather not say|decline to state|non-?binary|other)$/.test(
          value,
        )
      ) {
        return GenderEnum.PREFER_NOT_TO_SAY;
      }
      // Label found but the value isn't a recognized option — don't guess.
      return null;
    }

    return null;
  }

  /**
   * Only matches an explicit "Date of Birth:"/"DOB:" label, and only when the
   * value is in an unambiguous format (ISO, or a date with a named month).
   * Ambiguous numeric formats like "05/06/1990" (day-first vs. month-first
   * conventions disagree) are deliberately left unparsed rather than guessed.
   */
  private extractDob(lines: string[]): string | null {
    for (const line of lines) {
      const match = DOB_LABEL_REGEX.exec(line);
      if (!match) continue;
      return this.parseUnambiguousDate(match[1].trim().replace(/[.,;]+$/, ''));
    }

    return null;
  }

  private parseUnambiguousDate(value: string): string | null {
    let match = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/.exec(value);
    if (match) return this.toIsoDate(+match[1], +match[2], +match[3]);

    match = /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/.exec(value);
    if (match) {
      const monthIndex = MONTH_NAMES.indexOf(match[2].toLowerCase());
      if (monthIndex === -1) return null;
      return this.toIsoDate(+match[3], monthIndex + 1, +match[1]);
    }

    match = /^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/.exec(value);
    if (match) {
      const monthIndex = MONTH_NAMES.indexOf(match[1].toLowerCase());
      if (monthIndex === -1) return null;
      return this.toIsoDate(+match[3], monthIndex + 1, +match[2]);
    }

    return null;
  }

  private toIsoDate(year: number, month: number, day: number): string | null {
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    if (year < 1900 || year > new Date().getFullYear()) return null;

    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }
}
