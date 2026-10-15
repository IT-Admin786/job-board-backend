import type { Root } from 'hast';
import rehypeParse from 'rehype-parse';
import rehypeStringify from 'rehype-stringify';
import { unified } from 'unified';
import { visit } from 'unist-util-visit';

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

// rehype plugin: fills {{variable}} placeholders in text nodes and attribute
// values of the parsed html. Values are inserted as plain text, so
// rehype-stringify escapes them - a value can never add markup.
function rehypeTemplateVariables(variables: EmailTemplateVariables) {
  return (tree: Root) => {
    visit(tree, (node) => {
      if (node.type === 'text') {
        node.value = interpolate(node.value, variables);
        return;
      }

      if (node.type !== 'element') {
        return;
      }

      for (const [name, value] of Object.entries(node.properties)) {
        if (typeof value === 'string') {
          node.properties[name] = interpolate(value, variables);
        } else if (Array.isArray(value)) {
          node.properties[name] = value.map((item) =>
            typeof item === 'string' ? interpolate(item, variables) : item,
          );
        }
      }
    });
  };
}

function renderHtml(html: string, variables: EmailTemplateVariables): string {
  return String(
    unified()
      .use(rehypeParse, { fragment: true })
      .use(rehypeTemplateVariables, variables)
      .use(rehypeStringify)
      .processSync(html),
  );
}

// Replaces {{variable}} placeholders. The html body is rendered with rehype,
// which escapes values as text, and then sanitized with DOMPurify as a
// separate safety step (strips scripts, event handlers and unsafe URLs such as
// href="{{url}}" -> javascript:). A missing required variable is a
// programming error, so it throws rather than sending an email that still
// contains raw "{{...}}" placeholders.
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
      template.html && sanitizeEmailHtml(renderHtml(template.html, variables)),
    text: template.text && interpolate(template.text, variables),
  };
}
