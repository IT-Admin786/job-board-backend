import { ContactEntity } from '@/auth/contacts/entity';
import { EmployerJobOwner } from '@/job/jobs/types';

export const getEmployerJobOwner = (
  employer: ContactEntity,
): EmployerJobOwner => ({
  schoolId: employer.schoolId,
  managerId: employer.contactId,
});
