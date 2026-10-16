import DOMPurify from 'isomorphic-dompurify';

import { safeEmailUri } from '@/shared/constants/regex';

// Email HTML is static markup: no scripts, forms or embedded documents.
// Inline style attributes stay (most mail clients ignore <style> blocks), and
// links/images may only use http(s), mailto, tel or relative URLs.
const emailSanitizeConfig = {
  USE_PROFILES: { html: true },
  FORBID_TAGS: [
    'form',
    'input',
    'button',
    'textarea',
    'select',
    'iframe',
    'object',
    'embed',
  ],
  ALLOWED_URI_REGEXP: safeEmailUri,
  // Keep a leading <style> instead of dropping it with the implicit <head>.
  FORCE_BODY: true,
};

export function sanitizeEmailHtml(html: string): string {
  // isomorphic-dompurify creates a single jsdom window for the process on the
  // server, so no per-call DOM setup is needed here.
  return DOMPurify.sanitize(html, emailSanitizeConfig);
}
