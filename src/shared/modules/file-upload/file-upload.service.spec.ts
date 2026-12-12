import { createMock } from '@golevelup/ts-jest';

import { FileStorageProvider } from '@/shared/types';
import { FileUploadService } from './file-upload.service';
import { CloudinaryStorageProvider, LocalStorageProvider } from './providers';

describe('FileUploadService', () => {
  const folder = 'candidates/contact-1/profile-images';

  describe('isInFolder', () => {
    it('is false for a url the provider cannot read', () => {
      const provider = createMock<FileStorageProvider>();
      provider.keyFromUrl.mockImplementation(() => {
        throw new Error('not a storage url');
      });
      const service = new FileUploadService(provider);

      expect(service.isInFolder('https://example.com/me.png', folder)).toBe(
        false,
      );
      expect(provider.isInFolder).not.toHaveBeenCalled();
    });

    it('asks the provider about the key of the url', () => {
      const provider = createMock<FileStorageProvider>();
      provider.keyFromUrl.mockReturnValue(`${folder}/me.png`);
      provider.isInFolder.mockReturnValue(true);
      const service = new FileUploadService(provider);

      expect(service.isInFolder('https://files/me.png', folder)).toBe(true);
      expect(provider.isInFolder).toHaveBeenCalledWith(
        `${folder}/me.png`,
        folder,
      );
    });
  });

  describe.each([
    ['local storage', LocalStorageProvider, (path: string) => path],
    [
      'Cloudinary',
      CloudinaryStorageProvider,
      (path: string) => `image:${path}`,
    ],
  ])('%s keys', (_, Provider, key) => {
    const provider = Object.create(Provider.prototype) as FileStorageProvider;

    it.each([
      [`${folder}/me.png`, true],
      ['candidates/contact-2/profile-images/me.png', false],
      ['candidates/contact-1/profile-images-old/me.png', false],
      ['candidates/contact-1/documents/me.png', false],
    ])('%s in the folder: %s', (path, expected) => {
      expect(provider.isInFolder(key(path), folder)).toBe(expected);
    });
  });
});
