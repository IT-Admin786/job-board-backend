import { mapParsedResumeToJobApplicationFields } from '@/job/job-application/service/resume/resume-job-application-mapper.util';
import { ParsedResumeFields } from '@/job/job-application/types';
import { GenderEnum } from '@/shared/types';

function buildParsed(
  overrides: Partial<ParsedResumeFields> = {},
): ParsedResumeFields {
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
    ...overrides,
  };
}

describe('mapParsedResumeToJobApplicationFields', () => {
  it('maps a complete resume onto the approved response fields it supports', () => {
    const parsed = buildParsed({
      firstName: 'John',
      middleName: 'Q',
      lastName: 'Smith',
      email: 'john.smith@example.com',
      primaryMobile: '5551234567',
      alternateMobile: null,
      yearsOfExperience: 5,
      gender: GenderEnum.FEMALE,
      dob: '1990-01-15',
    });

    expect(mapParsedResumeToJobApplicationFields(parsed)).toEqual({
      firstName: 'John',
      middleName: 'Q',
      lastName: 'Smith',
      email: 'john.smith@example.com',
      primaryMobile: '5551234567',
      alternateMobile: null,
      yearsOfExperience: 5,
      gender: GenderEnum.FEMALE,
      dob: '1990-01-15',
      coverLetter: null,
    });
  });

  it('returns null for every field when the resume yielded no data', () => {
    expect(mapParsedResumeToJobApplicationFields(buildParsed())).toEqual({
      firstName: null,
      middleName: null,
      lastName: null,
      email: null,
      primaryMobile: null,
      alternateMobile: null,
      yearsOfExperience: null,
      gender: null,
      dob: null,
      coverLetter: null,
    });
  });

  it('always maps coverLetter to null — a resume is never treated as a cover letter', () => {
    const parsed = buildParsed({ firstName: 'John' });
    expect(
      mapParsedResumeToJobApplicationFields(parsed).coverLetter,
    ).toBeNull();
  });

  it('never forwards fields beyond the approved response subset, even if the parser output carries extras', () => {
    const parsedWithExtras = {
      ...buildParsed({ firstName: 'John', lastName: 'Doe' }),
      // Simulates a parser that (incorrectly) also returned unapproved data.
      skills: ['Java', 'SQL'],
      ssn: '123-45-6789',
      extractedText: 'full raw resume text',
      rawParserOutput: { anything: true },
    } as ParsedResumeFields & Record<string, unknown>;

    const result = mapParsedResumeToJobApplicationFields(parsedWithExtras);

    expect(Object.keys(result).sort()).toEqual(
      [
        'alternateMobile',
        'coverLetter',
        'dob',
        'email',
        'firstName',
        'gender',
        'lastName',
        'middleName',
        'primaryMobile',
        'yearsOfExperience',
      ].sort(),
    );
  });
});
