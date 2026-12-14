import { setSeederFactory } from 'typeorm-extension';

import { UsSchoolSeed } from '@/database/types/us-school-destrict';
import { buildLogoUrl } from '@/database/utils/seed-helpers';
import { SchoolEntity } from '@/school/schools/entity';
import {
  SchoolGradeEnum,
  SchoolLevelEnum,
  SchoolSectorEnum,
  SchoolTypeEnum,
} from '@/shared/types';

const SCHOOL_LEVELS: Record<UsSchoolSeed['level'], SchoolLevelEnum> = {
  elementary: SchoolLevelEnum.ELEMENTARY,
  middle: SchoolLevelEnum.MIDDLE,
  high: SchoolLevelEnum.HIGH,
};

// Seed grades are "Pre-K", "K" or a number; "13" (a fifth year) counts as 12.
const toSchoolGrade = (grade: string): SchoolGradeEnum | null => {
  if (grade === 'Pre-K') return SchoolGradeEnum.PRE_K;
  if (grade === 'K') return SchoolGradeEnum.KINDERGARTEN;

  const number = Math.min(Number(grade), 12);
  if (!Number.isInteger(number) || number < 1) return null;

  return `grade_${number}` as SchoolGradeEnum;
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
  // The seed data only has traditional public schools.
  school.sector = SchoolSectorEnum.PUBLIC;
  school.type = SchoolTypeEnum.TRADITIONAL;
  school.lowestGrade = toSchoolGrade(seed.lowestGrade);
  school.highestGrade = toSchoolGrade(seed.highestGrade);
  school.levels = [SCHOOL_LEVELS[seed.level]];

  return school;
});
