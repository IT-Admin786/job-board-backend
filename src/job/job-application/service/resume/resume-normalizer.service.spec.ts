import { ResumeNormalizerService } from '@/job/job-application/service/resume/resume-normalizer.service';
import { AffindaResumeData } from '@/job/job-application/types';

describe('ResumeNormalizerService', () => {
  let service: ResumeNormalizerService;

  beforeEach(() => {
    service = new ResumeNormalizerService();
  });

  function normalize(raw: Partial<AffindaResumeData>) {
    return service.normalize(raw);
  }

  describe('name', () => {
    it('maps the structured given/middle/family fields directly', () => {
      const result = normalize({
        person: { name: { given: 'Rohan', middle: 'Kumar', family: 'Sharma' } },
      });

      expect(result.firstName).toBe('Rohan');
      expect(result.middleName).toBe('Kumar');
      expect(result.lastName).toBe('Sharma');
    });

    it('returns null for missing name fields rather than fabricating them', () => {
      const result = normalize({ person: { name: {} } });

      expect(result.firstName).toBeNull();
      expect(result.lastName).toBeNull();
      expect(result.middleName).toBeNull();
    });

    it('returns null for all name fields when person is absent entirely', () => {
      const result = normalize({});

      expect(result.firstName).toBeNull();
      expect(result.lastName).toBeNull();
    });
  });

  describe('email', () => {
    it('extracts and lowercases a valid email', () => {
      const result = normalize({
        contact: { emails: ['Rohan.Sharma@Example.com'] },
      });
      expect(result.email).toBe('rohan.sharma@example.com');
    });

    it('returns null when no email is present', () => {
      expect(normalize({ contact: { emails: [] } }).email).toBeNull();
      expect(normalize({}).email).toBeNull();
    });

    it('returns null rather than a malformed value', () => {
      expect(
        normalize({ contact: { emails: ['not-an-email'] } }).email,
      ).toBeNull();
    });
  });

  describe('phone', () => {
    it('prefers the complete formatted number (with country code) over the raw input', () => {
      const result = normalize({
        contact: {
          phoneNumbers: [{ raw: '9876543210', formatted: '+91 98765 43210' }],
        },
      });
      expect(result.phone).toBe('+91 98765 43210');
    });

    it.each([['+1 (555) 123-4567'], ['+44 20 7946 0958'], ['+91 98765 43210']])(
      'preserves the complete formatted phone number %s without truncation',
      (formatted) => {
        const result = normalize({
          contact: { phoneNumbers: [{ formatted }] },
        });
        expect(result.phone).toBe(formatted);
      },
    );

    it('falls back to raw when formatted is unavailable', () => {
      const result = normalize({
        contact: { phoneNumbers: [{ raw: '9876543210', formatted: null }] },
      });
      expect(result.phone).toBe('9876543210');
    });

    it('returns null when no phone number is present', () => {
      expect(normalize({ contact: { phoneNumbers: [] } }).phone).toBeNull();
    });
  });

  describe('linkedin', () => {
    it('uses the website explicitly tagged type "linkedin"', () => {
      const result = normalize({
        contact: {
          websites: [
            { url: 'https://john.dev', type: 'personal' },
            { url: 'https://www.linkedin.com/in/john-doe', type: 'linkedin' },
          ],
        },
      });
      expect(result.linkedinUrl).toBe('https://www.linkedin.com/in/john-doe');
    });

    it('returns null rather than fabricating one when no site is tagged linkedin', () => {
      expect(
        normalize({
          contact: {
            websites: [{ url: 'https://john.dev', type: 'personal' }],
          },
        }).linkedinUrl,
      ).toBeNull();
      expect(normalize({}).linkedinUrl).toBeNull();
    });
  });

  describe('null vs missing handling', () => {
    it('never returns the strings "null" or "undefined"', () => {
      const result = normalize({
        person: undefined,
        contact: undefined,
        summary: undefined,
      });

      expect(JSON.stringify(result)).not.toContain('"null"');
      expect(JSON.stringify(result)).not.toContain('"undefined"');
    });

    it('defaults array fields to [] rather than null/undefined', () => {
      const result = normalize({});

      expect(result.skills).toEqual([]);
      expect(result.languages).toEqual([]);
      expect(result.websites).toEqual([]);
      expect(result.certifications).toEqual([]);
      expect(result.education).toEqual([]);
      expect(result.workExperience).toEqual([]);
    });
  });

  describe('skills/education/workExperience/certifications/languages', () => {
    it('maps present arrays', () => {
      const result = normalize({
        skills: [{ name: 'Node.js' }, { name: 'TypeScript' }],
        languages: [{ name: 'English' }, { name: 'Hindi' }],
        certifications: [{ name: 'AWS Certified Solutions Architect' }],
      });

      expect(result.skills).toEqual(['Node.js', 'TypeScript']);
      expect(result.languages).toEqual(['English', 'Hindi']);
      expect(result.certifications).toEqual([
        'AWS Certified Solutions Architect',
      ]);
    });

    it('maps education entries', () => {
      const result = normalize({
        education: [
          {
            institution: 'IIT Bombay',
            qualification: 'B.Tech',
            dateRange: {
              start: { date: '2014-01-01' },
              end: { date: '2018-01-01' },
            },
          },
        ],
      });

      expect(result.education).toEqual([
        {
          organization: 'IIT Bombay',
          degree: 'B.Tech',
          startDate: '2014-01-01',
          endDate: '2018-01-01',
          isCurrent: false,
        },
      ]);
    });

    it('maps work experience entries and derives currentEmployer from the current one', () => {
      const result = normalize({
        workExperience: [
          {
            jobTitle: 'Senior Engineer',
            organization: 'Acme',
            dateRange: {
              start: { date: '2021-01-01' },
              end: { current: true },
            },
          },
          {
            jobTitle: 'Engineer',
            organization: 'Beta',
            dateRange: {
              start: { date: '2018-01-01' },
              end: { date: '2020-12-01' },
            },
          },
        ],
      });

      expect(result.currentEmployer).toBe('Acme');
      expect(result.workExperience).toHaveLength(2);
      expect(result.workExperience[0]).toEqual({
        organization: 'Acme',
        jobTitle: 'Senior Engineer',
        startDate: '2021-01-01',
        endDate: null,
        isCurrent: true,
      });
    });

    it('returns null currentEmployer when nothing is marked current', () => {
      const result = normalize({
        workExperience: [
          { organization: 'Beta', dateRange: { end: { date: '2020-01-01' } } },
        ],
      });

      expect(result.currentEmployer).toBeNull();
    });
  });

  describe('yearsOfExperience', () => {
    it('derives years from employmentMetrics.totalExperienceMonths', () => {
      expect(
        normalize({ employmentMetrics: { totalExperienceMonths: 72 } })
          .yearsOfExperience,
      ).toBe(6);
    });

    it('rounds to one decimal place', () => {
      expect(
        normalize({ employmentMetrics: { totalExperienceMonths: 55 } })
          .yearsOfExperience,
      ).toBeCloseTo(4.6, 1);
    });

    it('returns null when absent', () => {
      expect(normalize({}).yearsOfExperience).toBeNull();
    });
  });

  describe('image/scanned resume response', () => {
    it('normalizes correctly when the raw data came from OCR (same schema shape)', () => {
      const result = normalize({
        person: { name: { given: 'Priya', family: 'Nair' } },
        contact: {
          emails: ['priya.nair.dev@example.com'],
          phoneNumbers: [
            { raw: 'Phone:9876543210', formatted: '+91 98765 43210' },
          ],
          websites: [
            {
              url: 'https://www.linkedin.com/in/priyanairdev',
              type: 'linkedin',
            },
          ],
        },
      });

      expect(result.firstName).toBe('Priya');
      expect(result.lastName).toBe('Nair');
      expect(result.email).toBe('priya.nair.dev@example.com');
      expect(result.phone).toBe('+91 98765 43210');
      expect(result.linkedinUrl).toBe(
        'https://www.linkedin.com/in/priyanairdev',
      );
    });
  });
});
