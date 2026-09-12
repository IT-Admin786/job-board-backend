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
    linkedinUrl: null,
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
      linkedinUrl: 'https://www.linkedin.com/in/john-smith',
    });

    expect(mapParsedResumeToJobApplicationFields(parsed)).toEqual({
      firstName: 'John',
      middleName: 'Q',
      lastName: 'Smith',
      email: 'john.smith@example.com',
      primaryMobile: '5551234567',
      alternateMobile: undefined,
      yearsOfExperience: 5,
      gender: GenderEnum.FEMALE,
      dob: '1990-01-15',
      linkedinUrl: 'https://www.linkedin.com/in/john-smith',
    });
  });

  it('converts every field to undefined when the resume yielded no data', () => {
    expect(mapParsedResumeToJobApplicationFields(buildParsed())).toEqual({
      firstName: undefined,
      middleName: undefined,
      lastName: undefined,
      email: undefined,
      primaryMobile: undefined,
      alternateMobile: undefined,
      yearsOfExperience: undefined,
      gender: undefined,
      dob: undefined,
      linkedinUrl: undefined,
    });
  });

  it('converts a null dob from the parser to undefined on the DTO', () => {
    const parsed = buildParsed({ dob: null });
    expect(mapParsedResumeToJobApplicationFields(parsed).dob).toBeUndefined();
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
        'dob',
        'email',
        'firstName',
        'gender',
        'lastName',
        'middleName',
        'primaryMobile',
        'yearsOfExperience',
        'linkedinUrl',
      ].sort(),
    );
  });

  it('converts a null linkedinUrl from the parser to undefined on the DTO', () => {
    const parsed = buildParsed({ linkedinUrl: null });
    expect(
      mapParsedResumeToJobApplicationFields(parsed).linkedinUrl,
    ).toBeUndefined();
  });

  it('forwards a successfully extracted linkedinUrl unchanged', () => {
    const parsed = buildParsed({
      linkedinUrl: 'https://www.linkedin.com/in/jane-doe',
    });
    expect(mapParsedResumeToJobApplicationFields(parsed).linkedinUrl).toBe(
      'https://www.linkedin.com/in/jane-doe',
    );
  });
});
