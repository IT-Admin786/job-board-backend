import type { DataSource } from 'typeorm';

import { SchoolEntity } from '@/school/schools/entity';

/**
 * The school a district's showcase employer works at and its jobs are posted
 * to: the district's first school by name.
 */
export function findDistrictAnchorSchool(
  dataSource: DataSource,
  districtName: string,
) {
  return dataSource.getRepository(SchoolEntity).findOne({
    where: { district: { name: districtName } },
    relations: { address: true, district: true },
    order: { name: 'ASC' },
  });
}

export function findSchoolsInState(dataSource: DataSource, stateCode: string) {
  return dataSource.getRepository(SchoolEntity).find({
    where: { address: { stateCode } },
    relations: { address: true, district: true },
    order: { name: 'ASC' },
  });
}
