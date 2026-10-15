import {
  emailTemplatePlaceholder,
  htmlSpecialChars,
  htmlUrlAttributeStart,
  safeUrlScheme,
  urlIgnoredChars,
  urlScheme,
} from '@/shared/constants/regex';
import { EmailTemplate, EmailTemplateVariables } from '@/shared/types';

const htmlEntities: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value: string): string {
  return value.replace(htmlSpecialChars, (char) => htmlEntities[char]);
}

// Escaping alone does not make a value safe inside href/src - e.g.
// "javascript:alert(1)" contains no special characters. Only http(s), mailto,
// tel and relative URLs are allowed there.
function assertSafeUrl(key: string, value: string): void {
  const normalized = value.replace(urlIgnoredChars, '');

  if (urlScheme.test(normalized) && !safeUrlScheme.test(normalized)) {
    throw new Error(
      `Email template variable "${key}" has an unsafe URL scheme`,
    );
  }
}

function interpolate(
  source: string,
  variables: EmailTemplateVariables,
  escape: boolean,
): string {
  return source.replace(
    emailTemplatePlaceholder,
    (_, key: string, offset: number) => {
      const value = String(variables[key]);

      if (!escape) {
        return value;
      }

      if (htmlUrlAttributeStart.test(source.slice(0, offset))) {
        assertSafeUrl(key, value);
      }

      return escapeHtml(value);
    },
  );
}

// Replaces {{variable}} placeholders. Values are HTML-escaped in the html body
// only, and values placed in URL attributes must use a safe scheme. The
// template markup itself is trusted (authored in code), so it is not sanitized. A missing variable is a programming error, so it throws rather than
// sending an email that still contains raw "{{...}}" placeholders.
export function renderTemplate(
  template: EmailTemplate,
  variables: EmailTemplateVariables = {},
): EmailTemplate {
  const sources = [template.subject, template.html, template.text];
  const missing = new Set<string>();

  for (const source of sources) {
    for (const [, key] of source?.matchAll(emailTemplatePlaceholder) ?? []) {
      if (variables[key] === undefined || variables[key] === null) {
        missing.add(key);
      }
    }
  }

  if (missing.size) {
    throw new Error(
      `Missing email template variables: ${Array.from(missing).join(', ')}`,
    );
  }

  return {
    subject: interpolate(template.subject, variables, false),
    html: template.html && interpolate(template.html, variables, true),
    text: template.text && interpolate(template.text, variables, false),
  };
}
