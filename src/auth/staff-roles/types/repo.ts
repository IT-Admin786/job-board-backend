import { CreateStaffRoleDto } from '@/auth/staff-roles/dto';

export interface RepoCreateStaffRole extends Omit<
  CreateStaffRoleDto,
  'deactivated'
> {
  deactivatedAt?: Date | null;
}

export type RepoUpdateStaffRole = Partial<RepoCreateStaffRole>;
