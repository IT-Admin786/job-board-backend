import { mkdtemp, readFile, rm } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';

import { ResumeStorageService } from '@/job/job-application/service/resume/resume-storage.service';

describe('ResumeStorageService', () => {
  let service: ResumeStorageService;
  let storageDir: string;
  const originalStorageDir = process.env.RESUME_STORAGE_DIR;

  beforeEach(async () => {
    storageDir = await mkdtemp(join(tmpdir(), 'resume-storage-spec-'));
    process.env.RESUME_STORAGE_DIR = storageDir;

    // env.RESUME_STORAGE_DIR is snapshotted once when @/env first loads, so
    // the env var change above only takes effect after resetting the module
    // registry and re-importing — both @/env and ResumeStorageService.
    jest.resetModules();

    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- dynamic import of a path-aliased module is typed `any` by the linter's resolver
    const storageModule: typeof import('@/job/job-application/service/resume/resume-storage.service') =
      await import('@/job/job-application/service/resume/resume-storage.service');
    service = new storageModule.ResumeStorageService();
  });

  afterEach(async () => {
    await rm(storageDir, { recursive: true, force: true });
    process.env.RESUME_STORAGE_DIR = originalStorageDir;
  });

  it('saves a file and returns a generated storage key with the original extension', async () => {
    const { storageKey } = await service.save(
      Buffer.from('hello world'),
      'resume.pdf',
    );

    expect(storageKey).toMatch(/^[0-9a-f-]{36}\.pdf$/);
  });

  it('writes the exact buffer contents to disk', async () => {
    const buffer = Buffer.from('resume contents');
    const { storageKey } = await service.save(buffer, 'resume.docx');

    const written = await readFile(join(storageDir, storageKey));
    expect(written).toEqual(buffer);
  });

  it('never uses the original filename for the stored path, preventing traversal', async () => {
    const dangerousNames = [
      '../../etc/passwd.pdf',
      '..\\..\\windows\\system32\\evil.pdf',
      'resume.pdf/../../evil.pdf',
    ];

    for (const name of dangerousNames) {
      const { storageKey } = await service.save(Buffer.from('x'), name);
      expect(storageKey).not.toContain('..');
      expect(storageKey).not.toContain('/');
      expect(storageKey).not.toContain('\\');
    }
  });

  it('generates a different storage key for every save, even for the same filename', async () => {
    const first = await service.save(Buffer.from('a'), 'resume.pdf');
    const second = await service.save(Buffer.from('b'), 'resume.pdf');

    expect(first.storageKey).not.toBe(second.storageKey);
  });

  it('reads back exactly what was saved', async () => {
    const buffer = Buffer.from('round trip contents');
    const { storageKey } = await service.save(buffer, 'resume.jpg');

    const readBack = await service.read(storageKey);
    expect(readBack).toEqual(buffer);
  });
});
