/**
 * Accounts are created by the admin with a username (e.g. "CUST1001") or a
 * real email. Supabase Auth needs an email, so a bare username is mapped to a
 * private, never-mailed address on our own domain.
 */
export const USERNAME_EMAIL_DOMAIN = 'users.alnakhlacoal.com';

const USERNAME_RE = /^[A-Za-z0-9._-]{3,40}$/;

export function isValidLoginId(raw: string): boolean {
  const v = raw.trim();
  if (v.includes('@')) return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  return USERNAME_RE.test(v);
}

export function loginIdToEmail(raw: string): string {
  const v = raw.trim().toLowerCase();
  return v.includes('@') ? v : `${v}@${USERNAME_EMAIL_DOMAIN}`;
}

/** Display form: username for synthetic addresses, the email otherwise. */
export function emailToLoginId(email: string | null | undefined): string {
  if (!email) return '';
  const suffix = `@${USERNAME_EMAIL_DOMAIN}`;
  return email.toLowerCase().endsWith(suffix) ? email.slice(0, -suffix.length).toUpperCase() : email;
}
