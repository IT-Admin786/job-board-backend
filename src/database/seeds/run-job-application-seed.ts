import dataSource from '@/config/typeorm.config';
import { JobApplicationSeeder } from './12-job-application.seeder';

async function main() {
  console.log('[INFO] Initializing database...');

  await dataSource.initialize();

  console.log('[INFO] Seeding job applications...');

  await new JobApplicationSeeder().run(dataSource);

  console.log('[INFO] Seeding complete');

  await dataSource.destroy();
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
