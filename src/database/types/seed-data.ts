import { JobScreeningQuestionInputType } from '@/job/job-screening-question-types/types';
import {
  JobApplicationStatusEnum,
  JobContractTypeEnum,
  JobLocationTypeEnum,
  JobPayCycleEnum,
  JobStatusEnum,
} from '@/job/types';
import {
  EducationLevel,
  InputTypesEnum,
  LanguageAbilityEnum,
  MailTemplateVariableTypeEnum,
} from '@/shared/types';
import { GenderEnum } from '@/shared/types/contact';

export type StaffRoleSeed = {
  name: string;
  description: string;
  priority: number;
};

export type StaffSeed = {
  firstName: string;
  lastName: string;
  email: string;
  staffRole: string;
  profileUrl: string;
  deactivated?: boolean;
};

export type MasterSeed = {
  name: string;
  description: string;
};

export type RolePermissionSeed = {
  master: string;
  canView?: boolean;
  canAdd?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
};

export type RoleSeed = {
  name: string;
  description: string;
  priority: number;
  permissions: RolePermissionSeed[];
};

export type JobProfileTemplatesSeed = {
  description: string;
  responsibilities: string[];
  requirements: string[];
  preferredQualifications: string[];
};

export type JobProfileSeed = {
  name: string;
  // Name of a JOB_CATEGORIES entry.
  jobCategory: string;
  deactivated?: boolean;
  templates: JobProfileTemplatesSeed;
};

export type JobBenefitTemplateSeed = {
  name: string;
  description: string;
  items: string[];
  deactivated?: boolean;
};

export type JobScreeningOptionSeed = {
  value: string;
  label: string;
};

export type JobScreeningQuestionTypeSeed = {
  name: string;
  questionTemplate: string;
  inputType: JobScreeningQuestionInputType;
  options?: JobScreeningOptionSeed[];
  deactivated?: boolean;
};

export type JobScreeningQuestionTemplateSeed = {
  question: string;
  inputType: JobScreeningQuestionInputType;
  // Name of the JobScreeningQuestionTypeSeed the template was created from.
  type?: string;
  options?: JobScreeningOptionSeed[];
  idealAnswers?: string[];
  dealBreaker?: boolean;
  required?: boolean;
};

export type JobScreeningQuestionTemplateGroupSeed = {
  name: string;
  description?: string;
  // Questions of the profile's templates. A question can be in several groups.
  questions: string[];
};

export type JobProfileScreeningQuestionsSeed = {
  // Name of a JobProfileSeed.
  profile: string;
  templates: JobScreeningQuestionTemplateSeed[];
  groups: JobScreeningQuestionTemplateGroupSeed[];
};

export type JobScreeningSeed = {
  // Name of a JobScreeningQuestionTypeSeed.
  type: string;
  idealAnswers?: string[];
  min?: number;
  max?: number;
  dealBreaker?: boolean;
  required?: boolean;
};

export type ShowcaseJobSeed = {
  title: string;
  profile: string;
  jobCategory: string;
  district: string;
  contractType: JobContractTypeEnum;
  locationType: JobLocationTypeEnum;
  minPay: number;
  maxPay: number;
  paymentCycle: JobPayCycleEnum;
  status: JobStatusEnum;
  featured?: boolean;
  urgentlyNeeded?: boolean;
  noOfPositions: number;
  expectedHours: number;
  postedDaysAgo: number;
  expiresInDays: number;
  benefitTemplate: string;
  workSchedule: string;
  languages: string[];
  staffManager: string;
  screening: JobScreeningSeed[];
};

export type ContactAddressSeed = {
  line1: string;
  city: string;
  state: string;
  stateCode: string;
  zip: string;
};

export type ContactLanguageSeed = {
  name: string;
  ability: LanguageAbilityEnum;
};

export type ContactEducationSeed = {
  level: EducationLevel;
  degree: string;
  school: string;
  schoolType: string;
  state: string;
  year: number;
  gpa?: string;
  current?: boolean;
};

export type CandidateSeed = {
  firstName: string;
  lastName: string;
  gender: GenderEnum;
  dob: string;
  // Name of a JobProfileSeed; drives certifications and employment titles.
  profile: string;
  address: ContactAddressSeed;
  bio: string;
  yearsOfExperience: number;
  languages: ContactLanguageSeed[];
  educations: ContactEducationSeed[];
  photo: string | null;
};

export type EmployerSeed = {
  firstName: string;
  lastName: string;
  gender: GenderEnum;
  email: string;
  mobile: string;
  // Employer works at the first school (by name) of this district.
  district: string;
  title: string;
  photo: string;
};

export type ReferencePersonSeed = {
  firstName: string;
  lastName: string;
  title: string;
  relationship: string;
};

export type CertificationSeed = {
  areaType: string;
  area: string;
  // Prefix of the fictional certificate number.
  prefix: string;
  // null means the certification does not expire.
  validYears: number | null;
  // Issuing authority for national certifications; state-issued ones use the
  // candidate's state.
  issuer?: string;
};

export type JobApplicationSeed = {
  // "First Last" of a CandidateSeed.
  candidate: string;
  // Title of a job from showcase-jobs.data.ts or jobs.json.
  job: string;
  status: JobApplicationStatusEnum;
  daysAgo: number;
  referralSource?: string;
  coverLetter?: boolean;
  remark?: string;
  notes?: string[];
};

export type SystemConfigSeed = {
  configKey: string;
  configValue: string;
  inputType: InputTypesEnum;
  description: string;
};

export type EmailTemplateSeed = {
  name: string;
  description: string;
  subject: string;
  html: string;
  text: string;
  variables: {
    name: string;
    type: MailTemplateVariableTypeEnum;
    isRequired: boolean;
  }[];
};
