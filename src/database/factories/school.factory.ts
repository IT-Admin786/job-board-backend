import { setSeederFactory } from 'typeorm-extension';

import { UsSchoolSeed } from '@/database/types/us-school-destrict';
import { SchoolEntity } from '@/school/schools/entity';

type SchoolFactoryMeta = {
  school: UsSchoolSeed;
  districtName: string;
  districtId: string;
  addressId: string;
  slug: string;
};

setSeederFactory(SchoolEntity, (meta) => {
  const {
    school: seed,
    districtName,
    districtId,
    addressId,
    slug,
  } = meta as SchoolFactoryMeta;

  const school = new SchoolEntity();
  school.name = seed.name;
  school.slug = slug;
  school.description = `${seed.name} is a public ${seed.level} school in ${seed.city}, ${seed.state}, serving grades ${seed.lowestGrade} through ${seed.highestGrade} as part of ${districtName}.`;
  school.website = null;
  school.logoUrl = null;
  school.marketingSubscribedAt = null;
  school.contactMobile = seed.contactMobile;
  school.districtId = districtId;
  school.addressId = addressId;

  return school;
});
