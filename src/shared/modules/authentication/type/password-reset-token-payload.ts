import { VerificationTokenPurposeEnum } from '@/shared/types';

// Payload of the token in a candidate password reset link. The email it was
// sent to is part of the signed payload, so the reset stops working if that
// email is removed from the contact. jti is stored hashed in
// auth.verification_tokens, which makes the link single-use.
export interface PasswordResetTokenPayload {
  sub: string; // ContactEntity.contactId
  email: string;
  purpose: VerificationTokenPurposeEnum.PASSWORD_RESET;
  jti: string;
}
