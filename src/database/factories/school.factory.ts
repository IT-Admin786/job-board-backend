import { setSeederFactory } from 'typeorm-extension';

import { UsSchoolSeed } from '@/database/types/us-school-destrict';
import { buildLogoUrl } from '@/database/utils/seed-helpers';
import { SchoolEntity } from '@/school/schools/entity';
import { SchoolLevelEnum, SchoolTypeEnum } from '@/shared/types';

const SCHOOL_LEVELS: Record<UsSchoolSeed['level'], SchoolLevelEnum> = {
  elementary: SchoolLevelEnum.ELEMENTARY,
  middle: SchoolLevelEnum.MIDDLE,
  high: SchoolLevelEnum.HIGH,
};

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
  school.logoUrl = buildLogoUrl(seed.name);
  school.marketingSubscribedAt = null;
  school.contactMobile = seed.contactMobile;
  school.districtId = districtId;
  school.addressId = addressId;
  school.verifiedAt = new Date();
  // The seed data only has public schools.
  school.type = SchoolTypeEnum.PUBLIC;
  school.levels = [SCHOOL_LEVELS[seed.level]];

  return school;
});
