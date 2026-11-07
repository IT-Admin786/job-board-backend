import { AffindaResumeData } from '@/job/job-application/schemas';
import { normalizeAffindaResumeData } from './resume-normalizer.util';

function withPhones(...formatted: (string | null)[]): AffindaResumeData {
  return {
    contact: {
      phoneNumbers: formatted.map((value) => ({ formatted: value })),
    },
  };
}

describe('normalizeAffindaResumeData - phone', () => {
  it.each([
    ['+91 9876543210', '9876543210'],
    ['919876543210', '9876543210'],
    ['+91-98765-43210', '9876543210'],
    ['(987) 654-3210', '9876543210'],
    ['9876543210', '9876543210'],
  ])('normalizes %s to %s', (input, expected) => {
    expect(normalizeAffindaResumeData(withPhones(input)).phone).toBe(expected);
  });

  it('falls back to raw when formatted is missing', () => {
    const data = {
      contact: { phoneNumbers: [{ raw: '+91 98765 43210' }] },
    } as AffindaResumeData;
    expect(normalizeAffindaResumeData(data).phone).toBe('9876543210');
  });

  it('normalizes the alternate phone the same way', () => {
    const result = normalizeAffindaResumeData(
      withPhones('+91 9876543210', '+91-91234-56789'),
    );
    expect(result.alternatePhone).toBe('9123456789');
  });

  it.each([
    ['missing', null],
    ['too short', '12345'],
    ['non-numeric', 'n/a'],
  ])('returns null for %s phone', (_, input) => {
    expect(normalizeAffindaResumeData(withPhones(input)).phone).toBeNull();
  });

  it('returns null when no phone numbers are present', () => {
    expect(normalizeAffindaResumeData({}).phone).toBeNull();
  });
});
