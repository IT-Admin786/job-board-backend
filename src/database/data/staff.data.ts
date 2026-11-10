import { StaffRoleSeed, StaffSeed } from '@/database/types/seed-data';

/**
 * Admin portal team. The superadmin itself is created by
 * SuperadminStaffSeeder; these are the extra roles and people that make the
 * Staff / Staff Roles screens look like a real back office.
 */
export const STAFF_ROLES: StaffRoleSeed[] = [
  {
    name: 'Recruitment Manager',
    description:
      'Owns job postings and the hiring pipeline: creates and publishes jobs, reviews applications and moves candidates between stages.',
    priority: 1,
  },
  {
    name: 'Recruiter',
    description:
      'Screens incoming applications, shortlists candidates and keeps candidate profiles up to date.',
    priority: 2,
  },
  {
    name: 'Content Editor',
    description:
      'Writes and publishes blog posts, moderates comments and manages the media library.',
    priority: 3,
  },
  {
    name: 'Support Specialist',
    description:
      'Helps districts, schools and candidates with account issues and data corrections.',
    priority: 4,
  },
];

export const STAFFS: StaffSeed[] = [
  {
    firstName: 'Danielle',
    lastName: 'Okafor',
    email: 'danielle.okafor@example.com',
    staffRole: 'Recruitment Manager',
    profileUrl: 'https://randomuser.me/api/portraits/women/44.jpg',
  },
  {
    firstName: 'Marcus',
    lastName: 'Reyes',
    email: 'marcus.reyes@example.com',
    staffRole: 'Recruiter',
    profileUrl: 'https://randomuser.me/api/portraits/men/32.jpg',
  },
  {
    firstName: 'Priya',
    lastName: 'Natarajan',
    email: 'priya.natarajan@example.com',
    staffRole: 'Recruiter',
    profileUrl: 'https://randomuser.me/api/portraits/women/68.jpg',
  },
  {
    firstName: 'Hannah',
    lastName: 'Becker',
    email: 'hannah.becker@example.com',
    staffRole: 'Content Editor',
    profileUrl: 'https://randomuser.me/api/portraits/women/21.jpg',
  },
  {
    firstName: 'Jamal',
    lastName: 'Whitfield',
    email: 'jamal.whitfield@example.com',
    staffRole: 'Support Specialist',
    profileUrl: 'https://randomuser.me/api/portraits/men/75.jpg',
  },
  {
    firstName: 'Kevin',
    lastName: 'Liu',
    email: 'kevin.liu@example.com',
    staffRole: 'Recruiter',
    profileUrl: 'https://randomuser.me/api/portraits/men/11.jpg',
    deactivated: true,
  },
];
