import { faker } from '@faker-js/faker';
import { setSeederFactory } from 'typeorm-extension';

import { slugify } from '@/database/utils/slugify';
import { SchoolEntity } from '@/school/schools/entity';

export type SchoolFactoryMeta = {
  districtId: string;
  addressId: string;
  city: string;
};

const SCHOOL_LEVELS = ['Elementary', 'Middle', 'High'];

setSeederFactory(SchoolEntity, (meta) => {
  const seed = meta as SchoolFactoryMeta;

  const level = faker.helpers.arrayElement(SCHOOL_LEVELS);
  const name = `${seed.city} ${faker.person.lastName()} ${level} School`;
  const slug = `${slugify(name)}-${faker.string.alphanumeric(6).toLowerCase()}`;

  const school = new SchoolEntity();
  school.name = name;
  school.slug = slug;
  school.description = faker.lorem.paragraph();
  school.website = faker.internet.url();
  school.logoUrl = null;
  school.marketingSubscribedAt = null;
  school.contactMobile = `+1${faker.string.numeric(10)}`;
  school.districtId = seed.districtId;
  school.addressId = seed.addressId;

  return school;
});
