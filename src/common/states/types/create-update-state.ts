import { CreateStateDto } from '@/common/states/dto';

export type StateCreate = Omit<CreateStateDto, 'deactivated'> & {
  deactivatedAt: Date | null;
};

export type StateUpdate = Partial<StateCreate>;
