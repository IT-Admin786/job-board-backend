import { DeepPartial } from 'typeorm';

import {
  NormalizedEducationEntry,
  NormalizedWorkExperienceEntry,
} from '@/job/job-application/schemas';
import { JobEducationEntity } from '@/job/job-educations/entity';
import { JobEmploymentHistoryEntity } from '@/job/job-employment-histories/entity';
import { EducationLevel } from '@/shared/types';
import { hasValue, safeDateFormat, safeDateParse } from '@/shared/utils';

// Affinda's work experience and education entries aren't shaped like the
// application's employment history and education rows, and can lack what
// those rows require. These map them to the application's rows, which are
// saved with its parsed fields and then copied to the contact by the
// contact sync (see JobApplicationContactSyncService).

// school_name, title and from_date are required, and Affinda doesn't always
// return all three: an entry without them is left out rather than given a
// made-up value. Entries that repeat the same employer, title and start
// date are kept once.
export function toApplicationEmploymentHistories(
  entries: NormalizedWorkExperienceEntry[],
): DeepPartial<JobEmploymentHistoryEntity>[] {
  const employmentHistories: DeepPartial<JobEmploymentHistoryEntity>[] = [];
  const seenKeys = new Set<string>();

  for (const entry of entries) {
    if (!hasValue(entry.organization) || !hasValue(entry.jobTitle)) {
      continue;
    }

    const fromDate = safeDateParse(entry.startDate);

    if (fromDate == null) {
      continue;
    }

    const key = `${entry.organization.toLowerCase()}|${entry.jobTitle.toLowerCase()}|${safeDateFormat(fromDate)}`;

    if (seenKeys.has(key)) {
      continue;
    }

    seenKeys.add(key);

    employmentHistories.push({
      schoolName: entry.organization,
      title: entry.jobTitle,
      employerName: entry.organization,
      fromDate,
      toDate: safeDateParse(entry.endDate),
      currentlyWorking: entry.isCurrent,
    });
  }

  return employmentHistories;
}

// A resume doesn't say the education level, so every entry is taken as
// undergraduate. name_of_school is required: an entry without an
// organization is left out. Entries that repeat the same school, degree and
// graduation date are kept once.
export function toApplicationEducations(
  entries: NormalizedEducationEntry[],
): DeepPartial<JobEducationEntity>[] {
  const educations: DeepPartial<JobEducationEntity>[] = [];
  const seenKeys = new Set<string>();

  for (const entry of entries) {
    if (!hasValue(entry.organization)) {
      continue;
    }

    const graduationDate = safeDateParse(entry.endDate);
    const key = `${entry.organization.toLowerCase()}|${(entry.degree ?? '').toLowerCase()}|${safeDateFormat(graduationDate)}`;

    if (seenKeys.has(key)) {
      continue;
    }

    seenKeys.add(key);

    educations.push({
      educationLevel: EducationLevel.UNDERGRADUATE,
      nameOfSchool: entry.organization,
      degree: hasValue(entry.degree) ? entry.degree : null,
      graduationDate,
      isCurrentlyPersuing: entry.isCurrent,
    });
  }

  return educations;
}
