import { CreateStaffDto } from '@/auth/staffs/dto';

export interface CreateStaffRepo extends Omit<CreateStaffDto, 'password'> {
  passwordHash: string;
  deactivatedAt: Date | null;
}

export type UpdateStaffRepo = Partial<Omit<CreateStaffRepo, 'passwordHash'>>;
