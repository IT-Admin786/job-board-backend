import { SchoolEntity } from '@/school/schools/entity';

export enum ProfileSectionEnum {
  BASIC_INFO = 'basic_info',
  COMPANY_DESCRIPTION = 'company_description',
  COMPANY_LOGO = 'company_logo',
  OFFICE_LOCATION = 'office_location',
  TEAM_MEMBERS = 'team_members',
}

export interface SchoolWithTeamCount {
  school: SchoolEntity;
  // Other active employers linked to the same school, excluding the
  // requesting employer.
  teamMemberCount: number;
}

export interface ProfileSectionField {
  key: string;
  isComplete: (profile: SchoolWithTeamCount) => boolean;
}

export interface ProfileSectionDefinition {
  id: ProfileSectionEnum;
  label: string;
  fields: ProfileSectionField[];
}

export interface ProfileSectionCompletion {
  id: ProfileSectionEnum;
  label: string;
  isComplete: boolean;
  completedFields: number;
  totalFields: number;
}

export interface ProfileCompletion {
  completionPercentage: number;
  completedFields: number;
  totalApplicableFields: number;
  completedSections: ProfileSectionCompletion[];
  pendingSections: ProfileSectionCompletion[];
}
