import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

import { LocalStorageProvider } from './local-storage.provider';

describe('LocalStorageProvider', () => {
  const prefix = 'https://files/uploads/';
  const folder = 'blogs/media';
  let sandbox: string;
  let basePath: string;
  let outside: string;
  let provider: LocalStorageProvider;

  beforeEach(() => {
    sandbox = mkdtempSync(join(tmpdir(), 'local-storage-'));
    basePath = join(sandbox, 'storage');
    outside = join(sandbox, 'target.png');
    mkdirSync(join(basePath, folder), { recursive: true });
    writeFileSync(outside, 'keep');
    provider = Object.assign(
      Object.create(LocalStorageProvider.prototype) as LocalStorageProvider,
      { basePath, urlPrefix: prefix },
    );
  });

  afterEach(() => rmSync(sandbox, { recursive: true, force: true }));

  const deleteUrl = async (path: string) =>
    provider.delete(provider.keyFromUrl(`${prefix}${path}`));

  describe('upload', () => {
    const file = (originalname: string, mimetype: string) =>
      ({
        originalname,
        mimetype,
        buffer: Buffer.from('x'),
        size: 1,
      }) as Express.Multer.File;

    it('names the file itself, with an extension from the MIME type', async () => {
      const result = await provider.upload(
        file('report.png%2f%2e%2e%2f%2e%2e%2ftarget%2epng', 'image/png'),
        folder,
      );

      expect(result.key).toMatch(/^blogs\/media\/[0-9a-f-]{36}\.png$/);
      expect(result.url).toBe(`${prefix}${result.key}`);
      expect(existsSync(join(basePath, result.key))).toBe(true);
    });

    it('stores an unknown type without an extension', async () => {
      const result = await provider.upload(file('a.php', 'text/x-php'), folder);

      expect(result.key).toMatch(/^blogs\/media\/[0-9a-f-]{36}$/);
    });
  });

  it('encodes each url segment', async () => {
    await expect(provider.getUrl('a b/c#d?.png')).resolves.toBe(
      `${prefix}a%20b/c%23d%3F.png`,
    );
  });

  describe('delete refuses anything outside basePath', () => {
    it.each([
      [
        'the encoded traversal from the review',
        `${folder}/report.png%2f%2e%2e%2f%2e%2e%2f%2e%2e%2f%2e%2e%2ftarget%2epng`,
      ],
      ['a literal ../', `${folder}/../../../target.png`],
      ['an encoded ../', `${folder}/%2e%2e/%2e%2e/%2e%2e/target.png`],
      ['an encoded backslash', `${folder}/..%5C..%5C..%5Ctarget.png`],
    ])('%s', async (_, path) => {
      await expect(deleteUrl(path)).rejects.toThrow();
      expect(existsSync(outside)).toBe(true);
    });

    it('a double-encoded traversal stays a plain name inside storage', async () => {
      // Decoded once, "%2e%2e%2f" is a literal file name, not a traversal.
      await expect(
        deleteUrl(`${folder}/%252e%252e%252ftarget.png`),
      ).resolves.toBeUndefined();
      expect(existsSync(outside)).toBe(true);
    });

    it('an absolute key', async () => {
      await expect(provider.delete(outside)).rejects.toThrow();
      expect(existsSync(outside)).toBe(true);
    });

    it('a malformed encoding', async () => {
      await expect(deleteUrl(`${folder}/%E0%A4%A.png`)).rejects.toThrow();
    });

    it('a previously stored unsafe key', async () => {
      await expect(
        provider.delete('blogs/media/x.png/../../../../target.png'),
      ).rejects.toThrow('unsafe');
      expect(existsSync(outside)).toBe(true);
    });

    it('a symlinked folder that leads outside', async () => {
      symlinkSync(sandbox, join(basePath, folder, 'escape'));

      await expect(deleteUrl(`${folder}/escape/target.png`)).rejects.toThrow(
        'outside storage',
      );
      expect(existsSync(outside)).toBe(true);
    });

    it('a symlinked file only loses the link', async () => {
      symlinkSync(outside, join(basePath, folder, 'link.png'));

      await deleteUrl(`${folder}/link.png`);

      expect(existsSync(join(basePath, folder, 'link.png'))).toBe(false);
      expect(existsSync(outside)).toBe(true);
    });
  });

  describe('delete of stored files', () => {
    it.each([
      ['a generated name', 'f3b1.png', 'f3b1.png'],
      ['an encoded space', 'my%20photo.png', 'my photo.png'],
      ['encoded special characters', 'a%23b%3F.png', 'a#b?.png'],
    ])('removes %s', async (_, urlName, fileName) => {
      writeFileSync(join(basePath, folder, fileName), 'x');

      await deleteUrl(`${folder}/${urlName}`);

      expect(existsSync(join(basePath, folder, fileName))).toBe(false);
    });

    it('replaces an image: the new one stays, the old one goes', async () => {
      const file = {
        originalname: 'me.png',
        mimetype: 'image/png',
        buffer: Buffer.from('x'),
        size: 1,
      } as Express.Multer.File;
      const old = await provider.upload(file, folder);
      const next = await provider.upload(file, folder);

      await provider.delete(provider.keyFromUrl(old.url));

      expect(existsSync(join(basePath, old.key))).toBe(false);
      expect(existsSync(join(basePath, next.key))).toBe(true);
    });

    it('is a no-op for a file already gone', async () => {
      await expect(deleteUrl(`${folder}/gone.png`)).resolves.toBeUndefined();
    });
  });
});
