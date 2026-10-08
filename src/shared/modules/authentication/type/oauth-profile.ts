// What an OAuth strategy's validate() hands to AuthService.oauthLogin —
// the same shape for every provider.
export interface OauthProfile {
  providerUserId: string; // Provider's `sub` (Google: 21-digit number)
  email: string | null;
  emailVerified: boolean;
  firstName: string;
  lastName: string | null;
  profileUrl: string | null;
}
