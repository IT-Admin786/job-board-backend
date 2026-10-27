import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { ContactsService } from '@/auth/contacts/service';
import { StaffsService } from '@/auth/staffs/service';
import { SystemConfigsService } from '@/common/system-configs/service';
import { JobCategoriesService } from '@/job/job-categories/service';
import { JobProfilesService } from '@/job/job-profiles/service';
import { JobRepository } from '@/job/jobs/repository';
import { AddressesService } from '@/school/addresses/service';
import { SchoolsService } from '@/school/schools/service';
import { JobsService } from './jobs.service';

describe('JobsService', () => {
  let service: JobsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JobsService,
        { provide: JobRepository, useValue: createMock<JobRepository>() },
        { provide: AddressesService, useValue: createMock<AddressesService>() },
        { provide: ContactsService, useValue: createMock<ContactsService>() },
        { provide: SchoolsService, useValue: createMock<SchoolsService>() },
        { provide: StaffsService, useValue: createMock<StaffsService>() },
        {
          provide: JobCategoriesService,
          useValue: createMock<JobCategoriesService>(),
        },
        {
          provide: JobProfilesService,
          useValue: createMock<JobProfilesService>(),
        },
        {
          provide: SystemConfigsService,
          useValue: createMock<SystemConfigsService>(),
        },
      ],
    }).compile();

    service = module.get<JobsService>(JobsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
