export const onlyAlpha = /^[a-zA-Z]+$/;

export const onlyAlphaWithSpaces = /^[a-zA-Z\s]+$/;

export const onlyAlphaNumeric = /^[a-zA-Z0-9]+$/;

export const onlyAlphaNumericWithSpaces = /^[a-zA-Z0-9\s]+$/;

export const onlyNumeric = /^[0-9]+$/;

export const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const regexEscapePattern = /[.*+?^${}()|[\]\\]/g;

export const cloudinaryResourceUrl =
  /^\/(image|video|raw)\/upload\/(?:v\d+\/)?(.+)$/;

export const fileExtension = /\.[a-zA-Z0-9]+$/;

// {{variable}} placeholders in email templates; group 1 is the variable name.
export const emailTemplatePlaceholder = /\{\{\s*([\w.-]+)\s*\}\}/g;

// URLs allowed in sanitized email HTML: http(s), mailto, tel, or relative
// (no scheme). Mirrors DOMPurify's ALLOWED_URI_REGEXP format.
export const safeEmailUri =
  /^(?:(?:https?|mailto|tel):|[^a-z]|[a-z+.-]+(?:[^a-z+.\-:]|$))/i;
