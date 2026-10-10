// StaffRoleEntity.name is free-text (see CreateStaffRoleDto), lowercased on
// create — this is the one role name AdminGuard treats as admin.
export const ADMIN_STAFF_ROLE_NAME = 'admin';

export interface AdminJwtPayload {
  sub: string; // StaffEntity.staffId
  // Informational only — AdminGuard never trusts this and always
  // re-checks the staff's current role/active status against the DB.
  role: string;
}

// Cookie the admin webportal stores the admin JWT in and forwards on
// server-side requests.
export const ADMIN_AUTH_COOKIE_NAME = 'staff_access_token';
