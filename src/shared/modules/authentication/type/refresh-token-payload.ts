import { AccessTokenPayload } from './access-token-payload';

export interface RefreshTokenPayload extends AccessTokenPayload {
  // Contact and employer tokens only — staff refresh tokens are stateless.
  sid?: string; // SessionEntity.sessionId
  // Random per-token secret; only its sha256 hash is stored in
  // SessionEntity.refreshTokenHash, so a DB leak can't mint tokens.
  jti?: string;
}
