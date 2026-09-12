import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { JobProfileTemplateEntity } from '@/job/job-profile-templates/entity';
import { JobProfileTemplateRepository } from '@/job/job-profile-templates/repository';
import { JobProfileTemplatesService } from '@/job/job-profile-templates/service';
import { JobProfileEntity } from '@/job/job-profiles/entity';
import { JobProfileRepository } from '@/job/job-profiles/repository';
import { JobProfilesService } from '@/job/job-profiles/service';
import { createTestingModule } from '@/shared/modules';
import { JobProfileTemplatesController } from './job-profile-templates-admin.controller';

describe('JobProfileTemplatesController', () => {
  let controller: JobProfileTemplatesController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [JobProfileTemplateEntity, JobProfileEntity],
      controllers: [JobProfileTemplatesController],
      providers: [
        JobProfileTemplatesService,
        JobProfileTemplateRepository,
        JobProfileRepository,
        JobProfilesService,
      ],
    });

    controller = module.get(JobProfileTemplatesController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
