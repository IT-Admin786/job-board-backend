export enum EmailTypeEnum {
  PERSONAL = 'personal',
  WORK = 'work',
  UNKNOWN = 'unknown',
}

export enum MobileTypeEnum {
  PERSONAL = 'personal',
  WORK = 'work',
  UNKNOWN = 'unknown',
}

export enum OauthProviderEnum {
  GOOGLE = 'google',
  LINKEDIN = 'linkedin',
  FACEBOOK = 'facebook',
  OTHER = 'other',
}

export enum VerificationTokenPurposeEnum {
  EMAIL_VERIFICATION = 'email_verification',
  MOBILE_VERIFICATION = 'mobile_verification',
  PASSWORD_RESET = 'password_reset',
  EMPLOYER_LOGIN = 'employer_login',
  CONTACT_LOGIN = 'contact_login',
  // Code that verifies an email being added to a profile. EMAIL_VERIFICATION
  // is the emailed link.
  CONTACT_EMAIL_OTP = 'contact_email_otp',
}

// Which auth cookies to clear: only the access token, or access and refresh.
export enum AuthCookieScopeEnum {
  ACCESS = 'access',
  ALL = 'all',
}
