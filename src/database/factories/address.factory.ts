import { faker } from '@faker-js/faker';
import { setSeederFactory } from 'typeorm-extension';

import type { UsSchoolDistrictSeed } from '@/database/data/us-school-districts.data';
import { AddressEntity } from '@/school/addresses/entity';

setSeederFactory(AddressEntity, (meta) => {
  const seed = meta as UsSchoolDistrictSeed;

  const address = new AddressEntity();
  address.addressLine1 = faker.location.streetAddress();
  address.addressLine2 = faker.datatype.boolean(0.3)
    ? faker.location.secondaryAddress()
    : null;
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
