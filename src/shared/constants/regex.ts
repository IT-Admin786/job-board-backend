export const onlyAlpha = /^[a-zA-Z]+$/;

export const onlyAlphaWithSpaces = /^[a-zA-Z\s]+$/;

export const onlyAlphaNumeric = /^[a-zA-Z0-9]+$/;

export const onlyAlphaNumericWithSpaces = /^[a-zA-Z0-9\s]+$/;

export const onlyNumeric = /^[0-9]+$/;

export const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const regexEscapePattern = /[.*+?^${}()|[\]\\]/g;

export const cloudinaryResourceUrl =
  /\/(image|video|raw)\/upload\/(?:v\d+\/)?(.+)$/;

export const fileExtension = /\.[a-zA-Z0-9]+$/;

// {{variable}} placeholders in email templates; group 1 is the variable name.
export const emailTemplatePlaceholder = /\{\{\s*([\w.-]+)\s*\}\}/g;

export const htmlSpecialChars = /[&<>"']/g;

// Matches up to the opening quote of a URL-bearing attribute, so a placeholder
// right after it is known to sit in a URL position (href="{{url}}").
export const htmlUrlAttributeStart =
  /\b(?:href|src|action|formaction|background|poster)\s*=\s*["']?\s*$/i;

// Schemes allowed for template variables rendered into URL attributes.
// Relative URLs (no scheme) are allowed as well.
export const safeUrlScheme = /^(?:https?|mailto|tel):/i;

// A leading "scheme:" before any "/", "?" or "#".
export const urlScheme = /^[^/?#]*:/;

// ASCII control characters and whitespace browsers strip from URLs before
// resolving the scheme ("java\tscript:" is still javascript:).
// eslint-disable-next-line no-control-regex -- matching control chars is the point
export const urlIgnoredChars = /[\u0000-\u0020\u007f]/g;
