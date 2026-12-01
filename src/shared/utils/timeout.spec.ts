import { withTimeout } from './timeout';

describe('withTimeout', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('resolves with the value when the promise settles in time', async () => {
    await expect(withTimeout(Promise.resolve(42), 100, 'late')).resolves.toBe(
      42,
    );
  });

  it('rejects with the given message when the promise takes too long', async () => {
    const result = withTimeout(new Promise(() => {}), 100, 'late');

    jest.advanceTimersByTime(100);

    await expect(result).rejects.toThrow('late');
  });

  it('passes on the rejection of the promise', async () => {
    await expect(
      withTimeout(Promise.reject(new Error('boom')), 100, 'late'),
    ).rejects.toThrow('boom');
  });
});
