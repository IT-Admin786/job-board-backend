import { CreateStaffDto } from '@/auth/staffs/dto';

export interface RepoCreateStaff extends Omit<CreateStaffDto, 'password'> {
  passwordHash: string;
  deactivatedAt: Date | null;
}

export type RepoUpdateStaff = Partial<Omit<RepoCreateStaff, 'passwordHash'>>;
