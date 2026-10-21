import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { UsSchoolDistrictSeed } from '@/database/types/us-school-destrict';

/**
 * Real US public school districts and schools sourced from the NCES Common
 * Core of Data (2022-23 directory, via the Urban Institute Education Data
 * Portal): the 10 largest districts by enrollment in every state + DC, plus
 * the California districts referenced in the sample jobs import data so the
 * job seeder can link jobs back to a school in the same city.
 *
 * Each district lists up to 2 of its largest open, non-charter high, middle
 * and elementary schools (more for NYC, whose schools are pooled from its 32
 * geographic districts). Names, street addresses, coordinates and phone
 * numbers are real; data lives in us-school-districts.json.
 */
export const US_SCHOOL_DISTRICTS: UsSchoolDistrictSeed[] = JSON.parse(
  readFileSync(join(__dirname, 'us-school-districts.json'), 'utf-8'),
) as UsSchoolDistrictSeed[];
