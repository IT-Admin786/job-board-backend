import { MasterSeed, RoleSeed } from '@/database/types/seed-data';
import { APPLICANT_ROLE_NAME, EMPLOYER_ROLE } from '@/shared/constants/role';

/**
 * Masters are the permission modules a contact role is granted access to
 * (auth.role_permissions). They mirror the areas of the public portal.
 */
export const MASTERS: MasterSeed[] = [
  {
    name: 'Jobs',
    description: 'Job postings a school publishes and candidates browse.',
  },
  {
    name: 'Job Applications',
    description: 'Applications submitted by candidates against a job.',
  },
  {
    name: 'Application Notes',
    description: 'Private hiring notes employers keep on an application.',
  },
  {
    name: 'School Profile',
    description: 'Public profile, logo and contact details of a school.',
  },
  {
    name: 'Candidate Profile',
    description:
      'Candidate education, employment history, certifications, languages and references.',
  },
  {
    name: 'Resumes & Documents',
    description: 'Resumes and cover letters uploaded with applications.',
  },
  {
    name: 'Blog Comments',
    description: 'Comments left on published blog posts.',
  },
];

export const ROLES: RoleSeed[] = [
  {
    name: APPLICANT_ROLE_NAME,
    description:
      'Educators and specialists looking for school-based roles. Can manage their own profile and apply to jobs.',
    priority: 2,
    permissions: [
      { master: 'Jobs', canView: true },
      {
        master: 'Job Applications',
        canView: true,
        canAdd: true,
        canEdit: true,
      },
      {
        master: 'Candidate Profile',
        canView: true,
        canAdd: true,
        canEdit: true,
        canDelete: true,
      },
      {
        master: 'Resumes & Documents',
        canView: true,
        canAdd: true,
        canDelete: true,
      },
      { master: 'Blog Comments', canView: true, canAdd: true },
    ],
  },
  {
    name: EMPLOYER_ROLE,
    description:
      'School and district hiring staff. Can post jobs for their school and review the applications they receive.',
    priority: 1,
    permissions: [
      {
        master: 'Jobs',
        canView: true,
        canAdd: true,
        canEdit: true,
        canDelete: true,
      },
      { master: 'Job Applications', canView: true, canEdit: true },
      {
        master: 'Application Notes',
        canView: true,
        canAdd: true,
        canEdit: true,
        canDelete: true,
      },
      { master: 'School Profile', canView: true, canEdit: true },
      { master: 'Candidate Profile', canView: true },
      { master: 'Resumes & Documents', canView: true },
      { master: 'Blog Comments', canView: true, canAdd: true },
    ],
  },
];
