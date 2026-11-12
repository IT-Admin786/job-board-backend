// An employer owns the jobs of their school, plus every job they posted, which
// for an employer without a school may be at a school they picked.
export type EmployerJobOwner = {
  schoolId: string | null;
  managerId: string;
};

// Takes an EmployerJobOwner as parameters, with the job aliased as `job`. A
// null schoolId never matches, leaving only the jobs the employer posted.
export const EMPLOYER_JOB_SCOPE =
  '(job.schoolId = :schoolId OR job.managerId = :managerId)';
