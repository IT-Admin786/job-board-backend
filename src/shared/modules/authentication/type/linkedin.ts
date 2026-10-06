// Claims returned by LinkedIn's OpenID Connect userinfo endpoint.
export interface LinkedinUserInfo {
  sub: string;
  email?: string;
  email_verified?: boolean;
  given_name?: string;
  family_name?: string;
  name?: string;
  picture?: string;
}
