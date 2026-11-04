// An employer owns the jobs of their school, plus the jobs they posted
// without a school.
export type EmployerJobOwner = {
  schoolId: string | null;
  managerId: string;
};
