import { CreateAddressDto } from '@/school/addresses/dto';
import { PointType } from '@/shared/types';

export type AddressCreate = Omit<CreateAddressDto, 'coordinates'> & {
  location: PointType | null;
};

export type AddressUpdate = Partial<AddressCreate>;
