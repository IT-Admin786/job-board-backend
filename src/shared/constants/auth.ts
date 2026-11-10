// Route prefixes of the auth controllers (without the global /api/{version}
// prefix). Also used to scope each subject's refresh-token cookie path, so the
// two can never drift apart.
export const AUTH_ROUTE_PREFIX = {
  STAFF: 'admin/auth/staff',
  CONTACT: 'auth/contact',
  EMPLOYER: 'auth/employer',
} as const;
