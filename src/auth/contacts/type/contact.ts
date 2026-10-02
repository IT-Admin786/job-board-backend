export interface CreateApplicantContactInput {
  firstName: string;
  lastName: string | null;
  email: string;
  mobile?: string;
  alternateMobile?: string;
  linkedinUrl?: string;
  dob?: string;
}

export interface ContactUniqueFields {
  emails?: string[];
  mobiles?: string[];
  linkedinUrl?: string;
}
