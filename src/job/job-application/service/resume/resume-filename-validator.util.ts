import { basename } from 'path';
import { BadRequestException } from '@nestjs/common';

// Matches a dangerous extension anywhere in the filename (e.g. "resume.php.pdf"),
// not just as the final extension, to defend against double-extension tricks.
const DANGEROUS_EXTENSION_REGEX =
  /\.(exe|sh|bat|cmd|com|scr|msi|dll|jar|vbs|vbe|ps1|psm1|app|apk|bin|out|cgi|php[0-9]?|py|pl|rb|jspx?|aspx?|m?js|cjs|html?|svg|wsf|ws|hta|reg|sys|drv|ocx)(?=\.|$)/i;
// eslint-disable-next-line no-control-regex -- intentionally matching control characters for security validation
const CONTROL_CHAR_REGEX = /[\x00-\x1f]/;
const MAX_FILENAME_LENGTH = 255;

function hasTraversalOrControlChars(value: string): boolean {
  return (
    value.includes('/') ||
    value.includes('\\') ||
    value.includes('..') ||
    CONTROL_CHAR_REGEX.test(value)
  );
}

export function sanitizeAndValidateResumeFileName(
  originalname: string,
): string {
  if (
    !originalname ||
    originalname.length > MAX_FILENAME_LENGTH ||
    hasTraversalOrControlChars(originalname)
  ) {
    throw new BadRequestException('Resume file name is invalid.');
  }

  // Also check the decoded form so a percent-encoded traversal sequence
  // (e.g. "%2e%2e%2f") cannot slip through.
  let decoded: string | null;
  try {
    decoded = decodeURIComponent(originalname);
  } catch {
    decoded = null;
  }

  if (
    decoded !== null &&
    decoded !== originalname &&
    hasTraversalOrControlChars(decoded)
  ) {
    throw new BadRequestException('Resume file name is invalid.');
  }

  if (DANGEROUS_EXTENSION_REGEX.test(originalname)) {
    throw new BadRequestException('Unsupported resume file format.');
  }

  return basename(originalname);
}
