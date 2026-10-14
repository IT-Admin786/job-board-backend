import {
  emailTemplatePlaceholder,
  htmlSpecialChars,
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

function interpolate(
  source: string,
  variables: EmailTemplateVariables,
  escape: boolean,
): string {
  return source.replace(emailTemplatePlaceholder, (_, key: string) => {
    const value = String(variables[key]);
    return escape ? escapeHtml(value) : value;
  });
}

// Replaces {{variable}} placeholders. Values are HTML-escaped in the html body
// only. A missing variable is a programming error, so it throws rather than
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
