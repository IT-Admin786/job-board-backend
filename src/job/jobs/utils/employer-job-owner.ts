import { ContactEntity } from '@/auth/contacts/entity';
import { JobEntity } from '@/job/jobs/entity';
import { EmployerJobOwner } from '@/job/jobs/types';

// When a school is required, the employer owns only the jobs of their school,
// not the jobs they posted elsewhere.
export const getEmployerJobOwner = (
  employer: ContactEntity,
  isSchoolRequired: boolean,
): EmployerJobOwner => ({
  schoolId: employer.schoolId,
  managerId: isSchoolRequired ? null : employer.contactId,
});

// Same ownership as EMPLOYER_JOB_SCOPE, for a job already loaded.
export const isEmployerJobOwner = (
  owner: EmployerJobOwner,
  job: Pick<JobEntity, 'schoolId' | 'managerId'>,
) =>
  (!!owner.schoolId && job.schoolId === owner.schoolId) ||
  (!!owner.managerId && job.managerId === owner.managerId);
