import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { DataSource, Repository } from 'typeorm';
import type { Seeder } from 'typeorm-extension';

import { slugify } from '@/database/utils/slugify';
import { JobCategoryEntity } from '@/job/job-categories/entity';
import { JobProfileEntity } from '@/job/job-profiles/entity';
import { JobEntity } from '@/job/jobs/entity';
import {
  JobContractTypeEnum,
  JobLocationTypeEnum,
  JobPayCycleEnum,
  JobShowPayByEnum,
  JobStatusEnum,
} from '@/job/types';
import { AddressEntity } from '@/school/addresses/entity';
import { DistrictEntity } from '@/school/districts/entity';
import { SchoolEntity } from '@/school/schools/entity';

type JobImportRow = {
  title: string;
  description: string;
  responsibilities: string;
  benefits: string;
  workSchedule: string;
  qualification: string;
  experience: string;
  datePosted: string;
  expirationDate: string;
  salaryType: 'Hourly' | 'Yearly';
  minimumSalary: number;
  maximumSalary: number;
  county: string;
  country: string;
  postalCode: string;
  organization: string;
  jobCategory: string;
  city: string;
  stateCode: string;
  jobType: string;
};

const CONTRACT_TYPE_BY_JOB_TYPE: Record<string, JobContractTypeEnum> = {
  'full time': JobContractTypeEnum.FULL_TIME,
  'part time': JobContractTypeEnum.PART_TIME,
  contract: JobContractTypeEnum.CONTRACT,
  temporary: JobContractTypeEnum.TEMPORARY,
  internship: JobContractTypeEnum.INTERNSHIP,
};

/**
 * Imports jobs from src/database/data/jobs.json (converted from the sample
 * jobs CSV export) and links each row to a school/address/district/category
 * seeded by the earlier seeders, matched by city + state code. Also
 * finds-or-creates a job profile per distinct role name (title minus the
 * " Job in <city>" suffix).
 * Re-runnable: skips rows whose title already exists as a job.
 */
export class JobSeeder implements Seeder {
  async run(dataSource: DataSource) {
    const jobs = this.loadJobs();

    const addressRepository = dataSource.getRepository(AddressEntity);
    const districtRepository = dataSource.getRepository(DistrictEntity);
    const schoolRepository = dataSource.getRepository(SchoolEntity);
    const jobCategoryRepository = dataSource.getRepository(JobCategoryEntity);
    const jobProfileRepository = dataSource.getRepository(JobProfileEntity);
    const jobRepository = dataSource.getRepository(JobEntity);

    for (const row of jobs) {
      const existingJob = await jobRepository.findOne({
        where: { title: row.title },
      });

      if (existingJob) {
        continue;
      }

      const address = await addressRepository.findOne({
        where: { city: row.city, stateCode: row.stateCode },
      });

      if (!address) {
        continue;
      }

      const district = await districtRepository.findOne({
        where: { addressId: address.addressId },
      });

      if (!district) {
        continue;
      }

      const school = await schoolRepository.findOne({
        where: { districtId: district.districtId },
      });

      if (!school) {
        continue;
      }

      const category = await this.findOrCreateJobCategory(
        jobCategoryRepository,
        row.jobCategory,
      );
      const profile = await this.findOrCreateJobProfile(
        jobProfileRepository,
        row.title,
      );

      const job = new JobEntity();
      job.schoolId = school.schoolId;
      job.addressId = address.addressId;
      job.jobCategoryId = category.jobCategoryId;
      job.jobProfileId = profile.jobProfileId;
      job.title = row.title;
      job.slug = await this.buildUniqueSlug(jobRepository, row.title);
      job.description = row.description;
      job.responsibilities = row.responsibilities;
      job.requirements = `${row.qualification} · Experience: ${row.experience}`;
      job.workSchedule = row.workSchedule;
      job.benefits = row.benefits;
      job.noOfPositions = 1;
      job.locationType = JobLocationTypeEnum.ON_SITE;
      job.contractType =
        CONTRACT_TYPE_BY_JOB_TYPE[row.jobType.toLowerCase()] ??
        JobContractTypeEnum.FULL_TIME;
      job.minPay = row.minimumSalary;
      job.maxPay = row.maximumSalary;
      job.showPayBy =
        row.salaryType === 'Hourly'
          ? JobShowPayByEnum.HOURLY
          : JobShowPayByEnum.ANNUALLY;
      job.paymentCycle =
        row.salaryType === 'Hourly'
          ? JobPayCycleEnum.HOURLY
          : JobPayCycleEnum.YEARLY;
      job.doNotDisclosePay = false;
      job.urgentlyNeeded = false;
      job.status = JobStatusEnum.OPEN;
      job.postedOn = new Date(row.datePosted);
      job.expiresAt = new Date(row.expirationDate);
      job.featured = false;

      await jobRepository.save(job);
    }
  }

  private loadJobs(): JobImportRow[] {
    const filePath = join(__dirname, '../data/jobs.json');
    const raw = readFileSync(filePath, 'utf-8');

    return JSON.parse(raw) as JobImportRow[];
  }

  private async findOrCreateJobCategory(
    repository: Repository<JobCategoryEntity>,
    name: string,
  ) {
    const existing = await repository.findOne({ where: { name } });

    if (existing) {
      return existing;
    }

    const category = new JobCategoryEntity();
    category.name = name;

    return repository.save(category);
  }

  private async findOrCreateJobProfile(
    repository: Repository<JobProfileEntity>,
    title: string,
  ) {
    const name = title.split(' Job in ')[0].trim();
    const existing = await repository.findOne({ where: { name } });

    if (existing) {
      return existing;
    }

    const profile = new JobProfileEntity();
    profile.name = name;

    return repository.save(profile);
  }

  private async buildUniqueSlug(
    repository: Repository<JobEntity>,
    title: string,
  ) {
    const baseSlug = slugify(title);
    let slug = baseSlug;
    let suffix = 1;

    while (await repository.findOne({ where: { slug } })) {
      suffix += 1;
      slug = `${baseSlug}-${suffix}`;
    }

    return slug;
  }
}
