import { setSeederFactory } from 'typeorm-extension';

import { DistrictEntity } from '@/school/districts/entity';

export type DistrictFactoryMeta = {
  name: string;
  addressId: string;
};

setSeederFactory(DistrictEntity, (meta) => {
  const seed = meta as DistrictFactoryMeta;

  const district = new DistrictEntity();
  district.name = seed.name;
  district.addressId = seed.addressId;

  return district;
});
