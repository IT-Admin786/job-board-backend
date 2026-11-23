// Route prefixes of the auth controllers (without the global /api/{version}
// prefix). Also used to scope each subject's refresh-token cookie path, so the
// two can never drift apart.
export const AUTH_ROUTE_PREFIX = {
  STAFF: 'admin/auth/staff',
  CONTACT: 'auth/contact',
  EMPLOYER: 'auth/employer',
} as const;

// common.system_configs keys holding expiry times, in minutes. Seeded by
// migrations, editable by admins.
// Lifetime of an emailed login otp.
export const VERIFICATION_OTP_EXPIRY_CONFIG_KEY = 'VERIFICATION_OTP_EXPIRY';
// Lifetime of a candidate email verification link.
export const EMAIL_VERIFICATION_LINK_EXPIRY_CONFIG_KEY =
  'EMAIL_VERIFICATION_LINK_EXPIRY';
// Lifetime of a candidate password reset link.
export const PASSWORD_RESET_LINK_EXPIRY_CONFIG_KEY =
  'PASSWORD_RESET_LINK_EXPIRY';
