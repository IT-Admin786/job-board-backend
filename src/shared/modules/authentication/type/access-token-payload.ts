import { AuthSubjectEnum } from './auth-subject';

// What ContactJwtStrategy adds to the request, next to the contact itself.
export type ContactAuthInfo = Pick<AccessTokenPayload, 'type'>;

export interface AccessTokenPayload {
  sub: string; // StaffEntity.staffId | ContactEntity.contactId (contact and employer)
  // Which table `sub` refers to — a staff token is never accepted on a
  // contact route (and vice versa), see StaffJwtStrategy/ContactJwtStrategy.
  type: AuthSubjectEnum;
}
