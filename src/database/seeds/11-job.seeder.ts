import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ILike, type DataSource, type Repository } from 'typeorm';
import type { Seeder } from 'typeorm-extension';

import { ContactEntity } from '@/auth/contacts/entity';
import { StaffEntity } from '@/auth/staffs/entity';
import { LanguageEntity } from '@/common/languages/entity';
import {
  JOB_BENEFIT_TEMPLATES,
  JOB_PROFILES,
} from '@/database/data/job-profiles.data';
import { SHOWCASE_JOBS } from '@/database/data/showcase-jobs.data';
import { JobScreeningSeed, ShowcaseJobSeed } from '@/database/types/seed-data';
import { buildUniqueSlug, daysFromNow } from '@/database/utils/seed-helpers';
import {
  escapeHtml,
  linesToListHtml,
  resolveFieldTokens,
  toListHtml,
  toParagraphHtml,
  toSectionsHtml,
} from '@/database/utils/seed-html';
import { findDistrictAnchorSchool } from '@/database/utils/seed-queries';
import { JobLanguageEntity } from '@/job/entity/job-languages.entity';
import { JobCategoryEntity } from '@/job/job-categories/entity';
import { JobProfileEntity } from '@/job/job-profiles/entity';
import { JobScreeningQuestionTypeEntity } from '@/job/job-screening-question-types/entity';
import { JobScreeningQuestionEntity } from '@/job/job-screening-questions/entity';
import { JobEntity } from '@/job/jobs/entity';
import {
  JobContractTypeEnum,
  JobLocationTypeEnum,
  JobPayCycleEnum,
  JobShowPayByEnum,
  JobStatusEnum,
} from '@/job/types';
import { SchoolEntity } from '@/school/schools/entity';
import { EMPLOYER_ROLE } from '@/shared/constants/role';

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

const CONTRACT_TYPE_LABELS: Record<JobContractTypeEnum, string> = {
  [JobContractTypeEnum.FULL_TIME]: 'full-time',
  [JobContractTypeEnum.PART_TIME]: 'part-time',
  [JobContractTypeEnum.CONTRACT]: 'contract',
  [JobContractTypeEnum.TEMPORARY]: 'temporary',
  [JobContractTypeEnum.INTERNSHIP]: 'internship',
};

/**
 * Creates the jobs:
 * 1. The sample import in src/database/data/jobs.json, linked to a school in
 *    the same city. Its plain-text fields are converted to the editor's HTML;
 *    jobs whose expiration date has passed are closed.
 * 2. The showcase jobs in showcase-jobs.data.ts, posted at their district's
 *    anchor school with content rendered from the job profile templates,
 *    the benefit template, job languages and screening questions. The
 *    school's employer contact (if any) becomes the job's manager.
 * Re-runnable: skips jobs whose title already exists.
 */
export class JobSeeder implements Seeder {
  async run(dataSource: DataSource) {
    await this.createImportedJobs(dataSource);
    await this.createShowcaseJobs(dataSource);
  }

  private async createImportedJobs(dataSource: DataSource) {
    const schoolRepository = dataSource.getRepository(SchoolEntity);
    const jobCategoryRepository = dataSource.getRepository(JobCategoryEntity);
    const jobProfileRepository = dataSource.getRepository(JobProfileEntity);
    const jobRepository = dataSource.getRepository(JobEntity);

    for (const row of this.loadJobs()) {
      const existingJob = await jobRepository.findOne({
        where: { title: row.title },
      });

      if (existingJob) {
        continue;
      }

      const school = await schoolRepository.findOne({
        where: { address: { city: row.city, stateCode: row.stateCode } },
        relations: { address: true },
        order: { name: 'ASC' },
      });

      if (!school?.address) {
        continue;
      }

      const category = await this.findOrCreateJobCategory(
        jobCategoryRepository,
        row.jobCategory,
      );
      const profile = await this.findOrCreateJobProfile(
        jobProfileRepository,
        row.title.split(' Job in ')[0].trim(),
      );
      const expiresAt = new Date(row.expirationDate);

      const job = new JobEntity();
      job.schoolId = school.schoolId;
      job.addressId = school.address.addressId;
      job.jobCategoryId = category.jobCategoryId;
      job.jobProfileId = profile.jobProfileId;
      job.title = row.title;
      job.slug = await buildUniqueSlug(jobRepository, row.title);
      job.description = toSectionsHtml([
        ['', toParagraphHtml(escapeHtml(row.description))],
        ['Responsibilities', linesToListHtml(row.responsibilities)],
        [
          'Requirements',
          toListHtml(
            [row.qualification, `Experience: ${row.experience}`].map(
              escapeHtml,
            ),
          ),
        ],
        ['Work Schedule', linesToListHtml(row.workSchedule)],
        ['Benefits', linesToListHtml(row.benefits)],
      ]);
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
      job.status =
        expiresAt.getTime() < Date.now()
          ? JobStatusEnum.ClOSED
          : JobStatusEnum.OPEN;
      job.postedOn = new Date(row.datePosted);
      job.expiresAt = expiresAt;
      job.featured = false;

      await jobRepository.save(job);
    }
  }

  private async createShowcaseJobs(dataSource: DataSource) {
    const jobRepository = dataSource.getRepository(JobEntity);

    for (const seed of SHOWCASE_JOBS) {
      const existingJob = await jobRepository.findOne({
        where: { title: seed.title },
      });

      if (existingJob) {
        continue;
      }

      const school = await findDistrictAnchorSchool(dataSource, seed.district);
      const category = await dataSource
        .getRepository(JobCategoryEntity)
        .findOne({ where: { name: seed.jobCategory } });
      const profile = await dataSource
        .getRepository(JobProfileEntity)
        .findOne({ where: { name: seed.profile } });

      if (!school?.address || !category || !profile) {
        console.log(
          `[WARN] Missing school/category/profile, skipping job "${seed.title}"`,
        );
        continue;
      }

      const manager = await dataSource.getRepository(ContactEntity).findOne({
        where: {
          schoolId: school.schoolId,
          role: { name: ILike(EMPLOYER_ROLE) },
        },
      });
      const staffManager = await dataSource
        .getRepository(StaffEntity)
        .findOne({ where: { email: seed.staffManager } });

      await dataSource.transaction(async (entityManager) => {
        const job = await entityManager.save(
          entityManager.create(JobEntity, {
            ...this.buildShowcaseContent(seed, school.name),
            schoolId: school.schoolId,
            addressId: school.address.addressId,
            jobCategoryId: category.jobCategoryId,
            jobProfileId: profile.jobProfileId,
            managerId: manager?.contactId ?? null,
            staffManagerId: staffManager?.staffId ?? null,
            title: seed.title,
            slug: await buildUniqueSlug(jobRepository, seed.title),
            noOfPositions: seed.noOfPositions,
            expectedHours: seed.expectedHours,
            applyFromUrl: null,
            locationType: seed.locationType,
            contractType: seed.contractType,
            minPay: seed.minPay,
            maxPay: seed.maxPay,
            paymentCycle: seed.paymentCycle,
            showPayBy:
              seed.paymentCycle === JobPayCycleEnum.HOURLY
                ? JobShowPayByEnum.HOURLY
                : JobShowPayByEnum.ANNUALLY,
            doNotDisclosePay: false,
            urgentlyNeeded: seed.urgentlyNeeded ?? false,
            featured: seed.featured ?? false,
            status: seed.status,
            postedOn: daysFromNow(-seed.postedDaysAgo),
            expiresAt: daysFromNow(seed.expiresInDays),
            createdAt: daysFromNow(-seed.postedDaysAgo),
          }),
        );

        const languages = await entityManager.find(LanguageEntity);

        await entityManager.save(
          seed.languages.map((name) =>
            entityManager.create(JobLanguageEntity, {
              jobId: job.jobId,
              languageId: languages.find((language) => language.name === name)
                ?.languageId,
              name,
            }),
          ),
        );

        for (const screening of seed.screening) {
          await this.createScreeningQuestion(
            entityManager.getRepository(JobScreeningQuestionEntity),
            entityManager.getRepository(JobScreeningQuestionTypeEntity),
            job.jobId,
            screening,
          );
        }
      });
    }
  }

  /** Renders the profile templates (and benefit template) for this job. */
  private buildShowcaseContent(seed: ShowcaseJobSeed, schoolName: string) {
    const templates = JOB_PROFILES.find(
      (profile) => profile.name === seed.profile,
    )?.templates;
    const benefits = JOB_BENEFIT_TEMPLATES.find(
      (template) => template.name === seed.benefitTemplate,
    );
    const values = {
      title: seed.profile,
      school: schoolName,
      contractType: CONTRACT_TYPE_LABELS[seed.contractType],
      expectedHours: String(seed.expectedHours),
      noOfPositions: String(seed.noOfPositions),
    };
    const resolve = (text: string) => resolveFieldTokens(text, values);

    return {
      description: toSectionsHtml([
        [
          '',
          templates ? toParagraphHtml(resolve(templates.description)) : null,
        ],
        [
          'Responsibilities',
          templates
            ? toListHtml(templates.responsibilities.map(resolve))
            : null,
        ],
        [
          'Requirements',
          templates ? toListHtml(templates.requirements.map(resolve)) : null,
        ],
        [
          'Preferred Qualifications',
          templates
            ? toListHtml(templates.preferredQualifications.map(resolve))
            : null,
        ],
        ['Work Schedule', linesToListHtml(seed.workSchedule)],
        [
          'Benefits',
          benefits ? toListHtml(benefits.items.map(escapeHtml)) : null,
        ],
      ]),
    };
  }

  private async createScreeningQuestion(
    questionRepository: Repository<JobScreeningQuestionEntity>,
    typeRepository: Repository<JobScreeningQuestionTypeEntity>,
    jobId: string,
    screening: JobScreeningSeed,
  ) {
    const type = await typeRepository.findOne({
      where: { name: screening.type },
      relations: { typeOptions: true },
    });

    if (!type) {
      console.log(
        `[WARN] Screening question type "${screening.type}" not found`,
      );
      return;
    }

    await questionRepository.save(
      questionRepository.create({
        jobId,
        jobScreeningQuestionTypeId: type.jobScreeningQuestionTypeId,
        question: type.questionTemplate,
        questionInputType: type.inputType,
        dealBreaker: screening.dealBreaker ?? false,
        isRequired: screening.required ?? true,
        minValue: screening.min ?? null,
        maxValue: screening.max ?? null,
        options: (type.typeOptions ?? []).map((option) => ({
          value: option.value,
          label: option.label,
        })),
        idealAnswers: (screening.idealAnswers ?? []).map((idealAnswer) => ({
          idealAnswer,
        })),
      }),
    );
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
    name: string,
  ) {
    const existing = await repository.findOne({ where: { name } });

    if (existing) {
      return existing;
    }

    const profile = new JobProfileEntity();
    profile.name = name;

    return repository.save(profile);
  }
}
