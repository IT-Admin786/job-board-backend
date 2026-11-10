export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export type AccessTokenOnly = Pick<AuthTokens, 'accessToken'>;
