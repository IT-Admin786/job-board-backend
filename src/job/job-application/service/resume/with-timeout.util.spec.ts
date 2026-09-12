import { BadRequestException } from '@nestjs/common';

import { withTimeout } from '@/job/job-application/service/resume/with-timeout.util';

describe('withTimeout', () => {
  it('resolves with the value when the promise settles before the timeout', async () => {
    const result = await withTimeout(
      Promise.resolve('done'),
      1000,
      'timed out',
    );
    expect(result).toBe('done');
  });

  it('rejects with a BadRequestException when the promise takes too long', async () => {
    const neverResolves = new Promise(() => {
      /* never settles */
    });

    await expect(
      withTimeout(
        neverResolves,
        10,
        'The resume could not be safely processed.',
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('propagates the original rejection when the promise fails before the timeout', async () => {
    await expect(
      withTimeout(Promise.reject(new Error('boom')), 1000, 'timed out'),
    ).rejects.toThrow('boom');
  });
});
