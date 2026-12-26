import { getDomain } from 'tldts';

// Hostname of a website, lower-cased and without "www.". The protocol is
// optional, as UrlField accepts urls without one. null when it can't be
// read, or has no domain of its own: an IP address or a public suffix (co.uk,
// github.io), under which anyone can register a domain.
export function websiteDomain(website: string | null) {
  const value = website?.trim() ?? '';
  const url = /^https?:\/\//i.test(value) ? value : `https://${value}`;

  if (!URL.canParse(url)) {
    return null;
  }

  const domain = new URL(url).hostname.replace(/^www\./, '');

  return getDomain(domain, { allowPrivateDomains: true }) === null
    ? null
    : domain;
}

// Whether the email is on the website's domain or a subdomain of it, e.g.
// jane@campbell.edu or jane@staff.campbell.edu for https://www.campbell.edu.
export function isEmailOnWebsiteDomain(email: string, website: string | null) {
  const domain = websiteDomain(website);

  if (domain === null) {
    return false;
  }

  const emailDomain = email.slice(email.lastIndexOf('@') + 1).toLowerCase();

  return emailDomain === domain || emailDomain.endsWith(`.${domain}`);
}
