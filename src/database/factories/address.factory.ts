import { setSeederFactory } from 'typeorm-extension';

import { UsAddressSeed } from '@/database/types/us-school-destrict';
import { AddressEntity } from '@/school/addresses/entity';

setSeederFactory(AddressEntity, (meta) => {
  const seed = meta as UsAddressSeed;

  const address = new AddressEntity();
  address.addressLine1 = seed.addressLine1;
  address.addressLine2 = null;
  address.city = seed.city;
  address.state = seed.state;
  address.stateCode = seed.stateCode;
  address.country = seed.country;
  address.countryCode = seed.countryCode;
  address.zipCode = seed.zipCode;
  address.location = {
    type: 'Point',
    coordinates: [seed.longitude, seed.latitude],
  };

  return address;
});
