import { setSeederFactory } from 'typeorm-extension';

import { JobCategoryEntity } from '@/job/job-categories/entity';

type JobCategoryFactoryMeta = {
  name: string;
  imageUrl: string;
};

setSeederFactory(JobCategoryEntity, (meta) => {
  const seed = meta as JobCategoryFactoryMeta;

  const jobCategory = new JobCategoryEntity();
  jobCategory.name = seed.name;
  jobCategory.imageUrl = seed.imageUrl;

  return jobCategory;
});
