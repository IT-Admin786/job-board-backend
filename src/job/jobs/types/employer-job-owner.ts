// An employer owns the jobs of their school, plus every job they posted, which
// for an employer without a school may be at a school they picked. When
// IS_SCHOOL_REQUIRED_TO_POST_JOB is on, only the jobs of their school count,
// so managerId is null.
export type EmployerJobOwner = {
  schoolId: string | null;
  managerId: string | null;
};

// Takes an EmployerJobOwner as parameters, with the job aliased as `job`. A
// null schoolId or managerId never matches, so that side of the OR is skipped.
export const EMPLOYER_JOB_SCOPE =
  '(job.schoolId = :schoolId OR job.managerId = :managerId)';
