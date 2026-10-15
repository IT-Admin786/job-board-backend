import { emailTemplatePlaceholder } from '@/shared/constants/regex';
import { EmailTemplate, EmailTemplateVariables } from '@/shared/types';
import { sanitizeEmailHtml } from './sanitize-html';

function interpolate(
  source: string,
  variables: EmailTemplateVariables,
): string {
  return source.replace(emailTemplatePlaceholder, (_, key: string) =>
    String(variables[key] ?? ''),
  );
}

export function renderTemplate(
  template: EmailTemplate,
  variables: EmailTemplateVariables = {},
  // Variables that may be omitted - they render as an empty string.
  optionalVariables: string[] = [],
): EmailTemplate {
  const sources = [template.subject, template.html, template.text];
  const missing = new Set<string>();

  for (const source of sources) {
    for (const [, key] of source?.matchAll(emailTemplatePlaceholder) ?? []) {
      if (
        (variables[key] === undefined || variables[key] === null) &&
        !optionalVariables.includes(key)
      ) {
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
    subject: interpolate(template.subject, variables),
    html:
      template.html && sanitizeEmailHtml(interpolate(template.html, variables)),
    text: template.text && interpolate(template.text, variables),
  };
}
