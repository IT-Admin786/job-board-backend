import { VerificationTokenPurposeEnum } from '@/shared/types';

// Payload of the token in a candidate email verification link. The email
// is part of the signed payload, so a link only ever verifies the address it
// was sent to. jti is stored hashed in auth.verification_tokens, which makes
// the link single-use.
export interface EmailVerificationTokenPayload {
  sub: string; // ContactEntity.contactId
  email: string;
  purpose: VerificationTokenPurposeEnum.EMAIL_VERIFICATION;
  jti: string;
}
