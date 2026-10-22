export type UsAddressSeed = {
  addressLine1: string;
  city: string;
  state: string;
  stateCode: string;
  zipCode: string;
  country: string;
  countryCode: string;
  latitude: number;
  longitude: number;
};

export type UsSchoolLevel = 'elementary' | 'middle' | 'high';

export type UsSchoolSeed = UsAddressSeed & {
  name: string;
  level: UsSchoolLevel;
  lowestGrade: string;
  highestGrade: string;
  contactMobile: string | null;
};

export type UsSchoolDistrictSeed = UsAddressSeed & {
  name: string;
  schools: UsSchoolSeed[];
};
