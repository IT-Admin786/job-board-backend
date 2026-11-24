/**
 * Building blocks for the seeded email template html (email-templates.data.ts).
 *
 * Email clients support far less than browsers, so everything here is
 * table-based with inline styles: no <style> blocks, no flex/grid, no web
 * fonts. The output must also survive sanitizeEmailHtml() (DOMPurify), which
 * keeps tables and style attributes but drops <html>/<head>, so the layout is
 * a body fragment.
 *
 * Values passed in are trusted seed text and may contain {{variables}} - the
 * renderer fills and escapes those at send time.
 */

// Shown in the header and footer of every email.
const BRAND_NAME = 'Job Board';

const COLORS = {
  page: '#f4f5f7',
  card: '#ffffff',
  border: '#e5e7eb',
  text: '#1f2937',
  muted: '#6b7280',
  brand: '#1d4ed8',
  brandSoft: '#eff6ff',
} as const;

// Selects the whole element on one tap/click, so it can be copied in one
// step. Email clients run no JavaScript, so a real "copy" button is not
// possible; this is the closest thing. Clients that ignore it fall back to
// normal selection.
const SELECT_ALL =
  '-webkit-user-select:all;-moz-user-select:all;user-select:all;';

const FONT =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

type EmailLayoutInput = {
  // Inbox preview line shown after the subject; hidden in the email body.
  preheader: string;
  heading: string;
  // Inner html, built from the helpers below.
  content: string;
  // Small print under the card, e.g. "you can ignore this email".
  footnote?: string;
};

export function emailLayout({
  preheader,
  heading,
  content,
  footnote,
}: EmailLayoutInput) {
  return [
    `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${COLORS.page};">${preheader}</div>`,
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${COLORS.page};font-family:${FONT};">`,
    `<tr><td align="center" style="padding:32px 16px;">`,
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;">`,
    // Header
    `<tr><td style="padding:0 8px 16px;font-size:20px;font-weight:700;color:${COLORS.brand};">${BRAND_NAME}</td></tr>`,
    // Card
    `<tr><td style="background-color:${COLORS.card};border:1px solid ${COLORS.border};border-radius:12px;border-top:4px solid ${COLORS.brand};padding:32px;">`,
    `<h1 style="margin:0 0 16px;font-size:22px;line-height:30px;font-weight:700;color:${COLORS.text};">${heading}</h1>`,
    content,
    `</td></tr>`,
    // Footer
    `<tr><td style="padding:24px 8px 0;font-size:12px;line-height:18px;color:${COLORS.muted};text-align:center;">`,
    footnote ? `<p style="margin:0 0 8px;">${footnote}</p>` : '',
    `<p style="margin:0;">This is an automated message from ${BRAND_NAME}, please do not reply.</p>`,
    `</td></tr>`,
    `</table>`,
    `</td></tr>`,
    `</table>`,
  ].join('');
}

export function emailParagraph(html: string) {
  return `<p style="margin:0 0 16px;font-size:16px;line-height:24px;color:${COLORS.text};">${html}</p>`;
}

// A filled button that also renders in Outlook (the background sits on the
// table cell, not only on the link).
export function emailButton(label: string, href: string) {
  return [
    `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px;">`,
    `<tr><td align="center" bgcolor="${COLORS.brand}" style="border-radius:8px;background-color:${COLORS.brand};">`,
    `<a href="${href}" target="_blank" style="display:inline-block;padding:14px 28px;font-size:16px;font-weight:600;line-height:20px;color:#ffffff;text-decoration:none;border-radius:8px;">${label}</a>`,
    `</td></tr>`,
    `</table>`,
  ].join('');
}

// For when the button can't be clicked: the same url in a box, as plain text
// that is selected whole on one tap/click (a link would open instead).
export function emailFallbackLink(href: string) {
  return [
    `<p style="margin:0 0 6px;font-size:13px;line-height:20px;color:${COLORS.muted};">If the button does not work, copy this link and paste it into your browser:</p>`,
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px;">`,
    `<tr><td style="background-color:${COLORS.page};border:1px dashed ${COLORS.border};border-radius:8px;padding:12px 14px;font-family:'Courier New', Courier, monospace;font-size:13px;line-height:20px;color:${COLORS.text};word-break:break-all;${SELECT_ALL}">${href}</td></tr>`,
    `</table>`,
  ].join('');
}

// A large, spaced-out one-time code, selected whole on one tap/click. The
// spacing is letter-spacing, not spaces, so the copied code has none.
// The copy button itself comes from the mail app (Gmail's "Copy code", iOS
// AutoFill) - it detects the code from the subject and body, see LOGIN_OTP
// in email-templates.data.ts.
export function emailCode(code: string) {
  return [
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px;">`,
    `<tr><td align="center" style="background-color:${COLORS.brandSoft};border:1px dashed ${COLORS.brand};border-radius:8px;padding:20px;font-family:'Courier New', Courier, monospace;font-size:32px;font-weight:700;letter-spacing:8px;color:${COLORS.brand};${SELECT_ALL}">${code}</td></tr>`,
    `</table>`,
  ].join('');
}

// Highlighted key/value rows, e.g. the job title and status of an
// application.
export function emailDetails(rows: { label: string; value: string }[]) {
  return [
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px;background-color:${COLORS.brandSoft};border-radius:8px;">`,
    ...rows.map(
      ({ label, value }) =>
        `<tr><td style="padding:12px 16px;font-size:13px;line-height:20px;color:${COLORS.muted};width:35%;">${label}</td><td style="padding:12px 16px;font-size:15px;line-height:20px;font-weight:600;color:${COLORS.text};">${value}</td></tr>`,
    ),
    `</table>`,
  ].join('');
}
