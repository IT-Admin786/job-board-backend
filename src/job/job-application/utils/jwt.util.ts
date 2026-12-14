import { JwtService } from '@nestjs/jwt';

import { env } from '@/env';
import { JobApplicationEntity } from '@/job/job-application/entity';
import { JobApplicationTokenPayload } from '@/job/job-application/types';

export async function getApplicationToken(
  jwtService: JwtService,
  jobApplication: JobApplicationEntity,
) {
  return jwtService.signAsync<JobApplicationTokenPayload>(
    { id: jobApplication.jobApplicationId },
    { secret: env.JWT_ACCESS_SECRET, expiresIn: 2 * 20 * 60 },
  );
}
