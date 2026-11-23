// Route prefixes of the auth controllers (without the global /api/{version}
// prefix). Also used to scope each subject's refresh-token cookie path, so the
// two can never drift apart.
export const AUTH_ROUTE_PREFIX = {
  STAFF: 'admin/auth/staff',
  CONTACT: 'auth/contact',
  EMPLOYER: 'auth/employer',
} as const;

// Lifetime of a candidate email verification link, in seconds (24 hours).
export const EMAIL_VERIFICATION_LINK_EXPIRES_IN = 24 * 60 * 60;

// Lifetime of a candidate password reset link, in seconds (1 hour).
export const PASSWORD_RESET_LINK_EXPIRES_IN = 60 * 60;
