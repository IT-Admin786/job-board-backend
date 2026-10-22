import { AuthSubjectEnum } from './auth-subject';

export interface AccessTokenPayload {
  sub: string; // StaffEntity.staffId | ContactEntity.contactId (contact and employer)
  // Which table `sub` refers to — a staff token is never accepted on a
  // contact route (and vice versa), see StaffJwtStrategy/ContactJwtStrategy.
  type: AuthSubjectEnum;
}
