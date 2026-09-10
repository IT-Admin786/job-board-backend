import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { JobApplicationStatusEnum } from '@/job/types';
import { UpdateJobApplicationStatusDto } from './update-job-application-status.dto';

describe('UpdateJobApplicationStatusDto', () => {
  it('accepts a valid status with an optional remark', async () => {
    const dto = plainToInstance(UpdateJobApplicationStatusDto, {
      status: JobApplicationStatusEnum.SHORTLISTED,
      remark: 'Strong candidate',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });

  it('rejects a status value outside JobApplicationStatusEnum', async () => {
    const dto = plainToInstance(UpdateJobApplicationStatusDto, {
      status: 'not-a-real-status',
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'status')).toBe(true);
  });

  it('rejects a missing status', async () => {
    const dto = plainToInstance(UpdateJobApplicationStatusDto, {
      remark: 'Missing status',
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'status')).toBe(true);
  });
});
