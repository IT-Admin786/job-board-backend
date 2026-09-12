import { ResumeParserService } from '@/job/job-application/service/resume/resume-parser.service';
import { GenderEnum } from '@/shared/types';

describe('ResumeParserService', () => {
  let service: ResumeParserService;

  beforeEach(() => {
    service = new ResumeParserService();
  });

  it('extracts a split name and mobile number from a well-formed resume', () => {
    const text = [
      'Jane Doe',
      'Senior Software Engineer',
      'jane.doe@example.com',
      '+1 555-123-4567',
      '',
      'Experience',
      'Acme Corp - Senior Engineer, 5 years experience',
    ].join('\n');

    const result = service.parse(text);

    expect(result.firstName).toBe('Jane');
    expect(result.middleName).toBeNull();
    expect(result.lastName).toBe('Doe');
    expect(result.primaryMobile).toBe('5551234567');
  });

  it('splits a three-or-more word name into first/middle/last', () => {
    const result = service.parse('Mary Jane Watson\nmary@example.com');
    expect(result.firstName).toBe('Mary');
    expect(result.middleName).toBe('Jane');
    expect(result.lastName).toBe('Watson');
  });

  it('leaves middleName null for a two-word name', () => {
    const result = service.parse('John Smith\njohn@example.com');
    expect(result.firstName).toBe('John');
    expect(result.middleName).toBeNull();
    expect(result.lastName).toBe('Smith');
  });

  it('extracts a second, distinct phone number as the alternate mobile', () => {
    const text = 'John Doe\n+1 555-123-4567\nAlt: +44 20-7946-0958';
    const result = service.parse(text);

    expect(result.primaryMobile).toBe('5551234567');
    expect(result.alternateMobile).toBe('2079460958');
  });

  it('does not duplicate the same phone number as both primary and alternate', () => {
    const text =
      'John Doe\n+1 555-123-4567 (call anytime)\nAlso reachable at +1 555-123-4567';
    const result = service.parse(text);

    expect(result.primaryMobile).toBe('5551234567');
    expect(result.alternateMobile).toBeNull();
  });

  it('extracts a bare national number with no "+" prefix as-is', () => {
    const result = service.parse('John Doe\n555-123-4567');
    expect(result.primaryMobile).toBe('5551234567');
  });

  describe('phone number extraction — full number preserved, never truncated', () => {
    it('extracts a full 10-digit Indian mobile number with a "+91" country code and a space', () => {
      const result = service.parse('John Doe\n+91 9876543210');
      expect(result.primaryMobile).toBe('9876543210');
      expect(result.primaryMobile).toHaveLength(10);
    });

    it('extracts a full 10-digit Indian mobile number with a "+91-" country code and a dash', () => {
      const result = service.parse('John Doe\n+91-9876543210');
      expect(result.primaryMobile).toBe('9876543210');
    });

    it('extracts a bare 10-digit Indian mobile number with no country code', () => {
      const result = service.parse('John Doe\n9876543210');
      expect(result.primaryMobile).toBe('9876543210');
    });

    it('extracts a full US number with a "+1" country code and space-separated groups', () => {
      const result = service.parse('John Doe\n+1 415 555 2671');
      expect(result.primaryMobile).toBe('4155552671');
    });

    it('extracts a full UK number with a "+44" country code and space-separated groups', () => {
      const result = service.parse('John Doe\n+44 20 7946 0958');
      expect(result.primaryMobile).toBe('2079460958');
    });

    it('never truncates an unbroken national number down to 8 digits (regression)', () => {
      // Previously, an earlier version of PHONE_REGEX capped the trailing
      // digit run at 4+4=8 digits, silently dropping the last 2 digits of
      // any unbroken 10-digit number such as this one.
      const result = service.parse('John Doe\n+91 9876543210');
      expect(result.primaryMobile).not.toBe('98765432');
      expect(result.primaryMobile).toBe('9876543210');
    });

    it('returns null when no phone number is present', () => {
      const result = service.parse('John Doe\njohn@example.com');
      expect(result.primaryMobile).toBeNull();
      expect(result.alternateMobile).toBeNull();
    });
  });

  it('never mistakes a work-experience year range for a phone number', () => {
    const result = service.parse(
      'John Doe\nAcme Corp, 2021-2023\nSenior Engineer',
    );
    expect(result.primaryMobile).toBeNull();
    expect(result.alternateMobile).toBeNull();
  });

  describe('email', () => {
    it('extracts an email address regardless of the label used', () => {
      expect(service.parse('John Doe\nEmail: john@example.com').email).toBe(
        'john@example.com',
      );
      expect(
        service.parse('John Doe\nEmail Address: john@example.com').email,
      ).toBe('john@example.com');
      expect(service.parse('John Doe\nE-mail: john@example.com').email).toBe(
        'john@example.com',
      );
    });

    it('lowercases the extracted email', () => {
      expect(service.parse('John Doe\nJOHN@EXAMPLE.COM').email).toBe(
        'john@example.com',
      );
    });

    it('returns null when no email is present', () => {
      expect(service.parse('John Doe\n+1 555-123-4567').email).toBeNull();
    });
  });

  describe('name — explicit "First Name:"/"Last Name:" labels take priority over the heuristic', () => {
    it('uses explicit labels when present, even ahead of a document header', () => {
      const result = service.parse(
        'RESUME\n\nFirst Name: John\nLast Name: Smith',
      );
      expect(result.firstName).toBe('John');
      expect(result.lastName).toBe('Smith');
    });

    it('falls back to the bare-name-line heuristic when no label is present', () => {
      const result = service.parse('Jane Doe\njane@example.com');
      expect(result.firstName).toBe('Jane');
      expect(result.lastName).toBe('Doe');
    });

    it.each([
      ['RESUME'],
      ['CV'],
      ['Curriculum Vitae'],
      ['Profile'],
      ['Contact'],
      ['About Me'],
    ])(
      'never mistakes the document header "%s" for the candidate name',
      (header) => {
        const result = service.parse(`${header}\n\nJane Doe\njane@example.com`);
        expect(result.firstName).toBe('Jane');
        expect(result.lastName).toBe('Doe');
      },
    );
  });

  it.each([['Skills'], ['Technical Skills'], ['Education'], ['Experience']])(
    'never mistakes the section header "%s" for the candidate name',
    (header) => {
      const result = service.parse(`${header}\n\nJane Doe\njane@example.com`);
      expect(result.firstName).toBe('Jane');
      expect(result.lastName).toBe('Doe');
    },
  );

  it('correctly extracts every field from the full diagnostic resume layout', () => {
    // The exact scenario that was previously failing: a document header line
    // ("RESUME") before labeled fields.
    const text = [
      'RESUME',
      '',
      'First Name: John',
      'Last Name: Smith',
      '',
      'Email: john.smith@example.com',
      '',
      'Mobile: +1 555 123 4567',
    ].join('\n');

    const result = service.parse(text);

    expect(result.firstName).toBe('John');
    expect(result.lastName).toBe('Smith');
    expect(result.email).toBe('john.smith@example.com');
    expect(result.primaryMobile).toBe('5551234567');
  });

  it('extracts years of experience', () => {
    const result = service.parse(
      'John Doe\n5+ years of experience in backend development',
    );
    expect(result.yearsOfExperience).toBe(5);
  });

  it('returns null years of experience when not stated', () => {
    const result = service.parse('John Doe\njohn@example.com');
    expect(result.yearsOfExperience).toBeNull();
  });

  describe('gender — only ever from an explicit label, never inferred', () => {
    it.each([
      ['Gender: Male', GenderEnum.MALE],
      ['Gender: M', GenderEnum.MALE],
      ['Sex: Female', GenderEnum.FEMALE],
      ['Gender: F', GenderEnum.FEMALE],
      ['Gender: Prefer not to say', GenderEnum.PREFER_NOT_TO_SAY],
      ['Gender: Non-binary', GenderEnum.PREFER_NOT_TO_SAY],
    ])('parses "%s" as %s', (line, expected) => {
      const result = service.parse(`John Doe\n${line}`);
      expect(result.gender).toBe(expected);
    });

    it('returns null when no gender label is present anywhere in the resume', () => {
      const result = service.parse(
        'Jane Doe\njane@example.com\n+1 555-123-4567',
      );
      expect(result.gender).toBeNull();
    });

    it('returns null rather than guessing when the label is present but the value is unrecognized', () => {
      const result = service.parse('John Doe\nGender: Unspecified');
      expect(result.gender).toBeNull();
    });

    it('never infers gender from a name alone', () => {
      // "Jane" and "John" would be common (and unreliable) gender cues if
      // any heuristic used them — confirm neither name alone triggers a guess.
      expect(service.parse('Jane Doe\njane@example.com').gender).toBeNull();
      expect(service.parse('John Doe\njohn@example.com').gender).toBeNull();
    });
  });

  describe('dob — only ever from an explicit label with an unambiguous format', () => {
    it.each([
      ['Date of Birth: 1990-01-15', '1990-01-15'],
      ['DOB: 1990-01-15', '1990-01-15'],
      ['D.O.B: 1990-01-15', '1990-01-15'],
      ['Date of Birth: 15 January 1990', '1990-01-15'],
      ['Date of Birth: January 15, 1990', '1990-01-15'],
      ['Date of Birth: January 15 1990', '1990-01-15'],
    ])('parses "%s" as %s', (line, expected) => {
      const result = service.parse(`John Doe\n${line}`);
      expect(result.dob).toBe(expected);
    });

    it('returns null when no date-of-birth label is present', () => {
      const result = service.parse('Jane Doe\njane@example.com');
      expect(result.dob).toBeNull();
    });

    it('does not guess an ambiguous day-first-vs-month-first numeric date', () => {
      // 05/06/1990 could mean 5 June or 6 May — deliberately left unparsed.
      const result = service.parse('John Doe\nDate of Birth: 05/06/1990');
      expect(result.dob).toBeNull();
    });

    it('returns null for an invalid calendar date rather than fabricating one', () => {
      const result = service.parse('John Doe\nDate of Birth: 2020-13-40');
      expect(result.dob).toBeNull();
    });

    it('never infers a date of birth from an unrelated date elsewhere in the resume', () => {
      const result = service.parse(
        'John Doe\nWork Experience\nAcme Corp, 2015-01-01 to 2020-01-01',
      );
      expect(result.dob).toBeNull();
    });
  });

  describe('linkedinUrl — found anywhere in the text, never fabricated', () => {
    it('extracts a full "https://www.linkedin.com" URL as-is', () => {
      const result = service.parse(
        'John Doe\nhttps://www.linkedin.com/in/john-doe',
      );
      expect(result.linkedinUrl).toBe('https://www.linkedin.com/in/john-doe');
    });

    it('extracts a "https://linkedin.com" URL (no "www.") as-is', () => {
      const result = service.parse(
        'John Doe\nhttps://linkedin.com/in/john-doe',
      );
      expect(result.linkedinUrl).toBe('https://linkedin.com/in/john-doe');
    });

    it('normalizes a scheme-less "www.linkedin.com" URL to an https:// URL', () => {
      const result = service.parse('John Doe\nwww.linkedin.com/in/john-doe');
      expect(result.linkedinUrl).toBe('https://www.linkedin.com/in/john-doe');
    });

    it('normalizes a bare "linkedin.com" URL (no scheme, no "www.") to an https:// URL', () => {
      const result = service.parse('John Doe\nlinkedin.com/in/john-doe');
      expect(result.linkedinUrl).toBe('https://linkedin.com/in/john-doe');
    });

    it('does not require the literal label "LinkedIn:"', () => {
      const result = service.parse(
        'John Doe\nProfile: https://www.linkedin.com/in/john-doe',
      );
      expect(result.linkedinUrl).toBe('https://www.linkedin.com/in/john-doe');
    });

    it('still extracts the URL when it does have a "LinkedIn:" label', () => {
      const result = service.parse(
        'John Doe\nLinkedIn: https://www.linkedin.com/in/john-doe',
      );
      expect(result.linkedinUrl).toBe('https://www.linkedin.com/in/john-doe');
    });

    it('returns null rather than fabricating a URL when none is present', () => {
      const result = service.parse('John Doe\njohn@example.com');
      expect(result.linkedinUrl).toBeNull();
    });
  });

  it('returns all-null fields when nothing can be found', () => {
    const result = service.parse('   \n   \n');
    expect(result).toEqual({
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
    });
  });

  it('buildEmptyResult returns all-null fields', () => {
    expect(service.buildEmptyResult()).toEqual({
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
    });
  });

  it('truncates pathologically long input rather than hanging or crashing (parser input limit)', () => {
    const hugeText = `Jane Doe\n+1 555-123-4567\n${'a'.repeat(500_000)}`;
    expect(() => service.parse(hugeText)).not.toThrow();
  });

  it('never treats <script> content as anything but inert text (no code execution surface)', () => {
    const text = 'John Doe\n<script>alert(1)</script>\n+1 555-123-4567';
    const result = service.parse(text);
    expect(result.firstName).toBe('John');
    expect(result.primaryMobile).toBe('5551234567');
  });

  describe('data leakage protection', () => {
    const sensitiveResume = [
      'Jane Doe',
      'jane.doe@example.com',
      '+1 555-123-4567',
      'SSN: 123-45-6789',
      'PAN: TESTPAN123',
      'Bank Account: 123456789',
      'Credit Card: 4111111111111111',
    ].join('\n');

    it('never returns an SSN as a mobile number', () => {
      const result = service.parse(sensitiveResume);
      expect(result.primaryMobile).not.toBe('123456789');
      expect(result.alternateMobile).not.toBe('123456789');
      expect(JSON.stringify(result)).not.toContain('123-45-6789');
    });

    it('never returns a bank account or credit card number as a mobile number', () => {
      const result = service.parse(sensitiveResume);
      expect(result.primaryMobile).not.toBe('123456789');
      expect(result.alternateMobile).not.toBe('123456789');
      expect(result.primaryMobile ?? '').not.toContain('4111111111111111');
      expect(result.alternateMobile ?? '').not.toContain('4111111111111111');
    });

    it('does not leak SSN/bank/card digits into either mobile field even with no real phone present', () => {
      const noPhone = [
        'Jane Doe',
        'jane.doe@example.com',
        'SSN: 123-45-6789',
        'Bank Account: 123456789',
        'Credit Card: 4111111111111111',
      ].join('\n');

      const result = service.parse(noPhone);
      expect(result.primaryMobile).toBeNull();
      expect(result.alternateMobile).toBeNull();
    });

    it('only ever exposes fields that exist on JobApplicationEntity — nothing else', () => {
      const result = service.parse(sensitiveResume);
      expect(Object.keys(result).sort()).toEqual(
        [
          'alternateMobile',
          'firstName',
          'lastName',
          'middleName',
          'primaryMobile',
          'yearsOfExperience',
          'gender',
          'dob',
          'email',
          'linkedinUrl',
        ].sort(),
      );
    });
  });
});
