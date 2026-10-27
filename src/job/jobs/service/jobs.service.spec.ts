import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { ContactEntity } from '@/auth/contacts/entity';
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
  let jobRepository: JobRepository;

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
    jobRepository = module.get<JobRepository>(JobRepository);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findEmployerJobPerformance', () => {
    it("queries only the employer's own school", async () => {
      const dto = { page: 1, limit: 10 };
      const findSpy = jest
        .spyOn(jobRepository, 'findEmployerJobPerformance')
        .mockResolvedValue([[], 0]);

      await service.findEmployerJobPerformance(
        { schoolId: 'school-1' } as ContactEntity,
        dto,
      );

      expect(findSpy).toHaveBeenCalledWith('school-1', dto);
    });

    it('returns an empty page without querying when there is no school', async () => {
      const findSpy = jest.spyOn(jobRepository, 'findEmployerJobPerformance');

      await expect(
        service.findEmployerJobPerformance(
          { schoolId: null } as ContactEntity,
          {},
        ),
      ).resolves.toEqual({ data: [], total: 0 });
      expect(findSpy).not.toHaveBeenCalled();
    });
  });
});
