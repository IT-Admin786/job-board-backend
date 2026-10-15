import createDOMPurify from 'dompurify';
import { JSDOM } from 'jsdom';

import { safeEmailUri } from '@/shared/constants/regex';

// One JSDOM window for the whole process - creating a window per render is
// slow and leaks memory. DOMPurify only uses it to parse, never to run scripts.
const purify = createDOMPurify(new JSDOM('').window);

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
  return purify.sanitize(html, emailSanitizeConfig);
}
