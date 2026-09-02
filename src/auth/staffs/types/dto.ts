import { CreateStaffDto } from '@/auth/staffs/dto';

export interface CreateStaffRepoDto extends Omit<CreateStaffDto, 'password'> {
  passwordHash: string;
  deactivatedAt: Date | null;
}

export type UpdateStaffRepoDto = Partial<
  Omit<CreateStaffRepoDto, 'passwordHash'>
>;
