import { readFile } from 'fs/promises';
import { join, sep } from 'path';

import { LocalStorageProvider } from './local-storage.provider';

describe('LocalStorageProvider', () => {
  const provider = new LocalStorageProvider();
  const file = {
    originalname: 'photo.png',
    buffer: Buffer.from('image'),
    mimetype: 'image/png',
    size: 5,
  } as Express.Multer.File;

  it('should be defined', () => {
    expect(provider).toBeDefined();
  });

  it('builds the key with the OS separator and the url with "/"', async () => {
    const { key, url } = await provider.upload(file, 'blogs/featured-images');

    try {
      expect(key).toMatch(
        new RegExp(`^blogs\\${sep}featured-images\\${sep}[0-9a-f-]{36}\\.png$`),
      );
      expect(url).not.toContain('\\');
      expect(url).toMatch(
        /\/uploads\/blogs\/featured-images\/[0-9a-f-]{36}\.png$/,
      );
      expect(provider.keyFromUrl(url).replace(/\\/g, '/')).toBe(
        key.replace(/\\/g, '/'),
      );
      await expect(readFile(join(provider['basePath'], key))).resolves.toEqual(
        file.buffer,
      );
    } finally {
      await provider.delete(key);
    }
  });

  it('turns Windows separators into "/" in urls', async () => {
    const url = await provider.getUrl('blogs\\media\\photo.png');

    expect(url).toMatch(/\/uploads\/blogs\/media\/photo\.png$/);
  });
});
