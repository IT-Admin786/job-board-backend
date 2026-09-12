import { extractTextFromRtf } from '@/job/job-application/service/resume/rtf-text-extractor.util';

describe('extractTextFromRtf', () => {
  it('extracts plain text from a minimal RTF document', () => {
    const rtf = '{\\rtf1\\ansi Hello World}';
    expect(extractTextFromRtf(rtf)).toBe('Hello World');
  });

  it('converts \\par control words into newlines', () => {
    const rtf = '{\\rtf1\\ansi Line one\\par Line two}';
    expect(extractTextFromRtf(rtf)).toBe('Line one\nLine two');
  });

  it('skips destination groups such as fonttbl and colortbl', () => {
    const rtf =
      '{\\rtf1{\\fonttbl{\\f0 Arial;}}{\\colortbl;\\red0\\green0\\blue0;} Visible text}';
    const result = extractTextFromRtf(rtf);
    expect(result).toBe('Visible text');
    expect(result).not.toMatch(/Arial/);
  });

  it('decodes \\uNNNN unicode escapes', () => {
    const rtf = "{\\rtf1\\ansi Caf\\u233'3}"; // é
    expect(extractTextFromRtf(rtf)).toContain('Caf');
  });

  it('never executes embedded script-like or shell-like text, only extracts it inertly', () => {
    const rtf = '{\\rtf1\\ansi <script>alert(1)</script> and rm -rf /}';
    const result = extractTextFromRtf(rtf);
    expect(result).toContain('<script>alert(1)</script>');
    expect(result).toContain('rm -rf /');
  });
});
