import { CreateDistrictAddressDto } from '@/school/district-addresses/dto';
import { PointType } from '@/shared/types';

export type DistrictAddressCreate = Omit<
  CreateDistrictAddressDto,
  'coordinates'
> & {
  location: PointType | null;
};

export type DistrictAddressUpdate = Partial<DistrictAddressCreate>;
