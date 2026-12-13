import { createMock } from '@golevelup/ts-jest';

import { env } from '@/env';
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
    [
      'local storage',
      LocalStorageProvider,
      (path: string) => path,
      { basePath: '/uploads' },
    ],
    [
      'Cloudinary',
      CloudinaryStorageProvider,
      (path: string) => `image:${path}`,
      {},
    ],
  ])('%s keys', (_, Provider, key, fields) => {
    const provider = Object.assign(
      Object.create(Provider.prototype) as FileStorageProvider,
      fields,
    );

    it.each([
      [`${folder}/me.png`, true],
      ['candidates/contact-2/profile-images/me.png', false],
      ['candidates/contact-1/profile-images-old/me.png', false],
      ['candidates/contact-1/documents/me.png', false],
    ])('%s in the folder: %s', (path, expected) => {
      expect(provider.isInFolder(key(path), folder)).toBe(expected);
    });
  });

  it('does not count a local key that leaves the folder through ..', () => {
    const provider = Object.assign(
      Object.create(LocalStorageProvider.prototype) as FileStorageProvider,
      { basePath: '/uploads' },
    );

    expect(
      provider.isInFolder(
        `${folder}/../../contact-2/profile-images/me.png`,
        folder,
      ),
    ).toBe(false);
  });

  describe('Cloudinary urls', () => {
    const provider = Object.create(
      CloudinaryStorageProvider.prototype,
    ) as FileStorageProvider;

    beforeEach(() => {
      jest.replaceProperty(env, 'CLOUDINARY_CLOUD_NAME', 'our-cloud');
    });

    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('reads a url of the configured cloud', () => {
      expect(
        provider.keyFromUrl(
          `https://res.cloudinary.com/our-cloud/image/upload/v1/${folder}/me.png`,
        ),
      ).toBe(`image:${folder}/me`);
    });

    it('does not read a url of another cloud as ours', () => {
      expect(() =>
        provider.keyFromUrl(
          `https://res.cloudinary.com/other-cloud/image/upload/v1/${folder}/me.png`,
        ),
      ).toThrow();
    });

    it('requires the delivery route right after the cloud name', () => {
      expect(() =>
        provider.keyFromUrl(
          `https://res.cloudinary.com/our-cloud/x/image/upload/v1/${folder}/me.png`,
        ),
      ).toThrow();
    });

    it('reads an unversioned url', () => {
      expect(
        provider.keyFromUrl(
          `https://res.cloudinary.com/our-cloud/image/upload/${folder}/me.png`,
        ),
      ).toBe(`image:${folder}/me`);
    });
  });

  describe('isSameFile', () => {
    const provider = Object.assign(
      Object.create(LocalStorageProvider.prototype) as FileStorageProvider,
      { urlPrefix: 'https://files/uploads/' },
    );
    const service = new FileUploadService(provider);

    it('treats a url with a query suffix as the same file', () => {
      expect(
        service.isSameFile(
          'https://files/uploads/a/me.png',
          'https://files/uploads/a/me.png?v=2',
        ),
      ).toBe(true);
    });

    it('treats a percent-encoded url as the same file', () => {
      expect(
        service.isSameFile(
          'https://files/uploads/a/me.png',
          'https://files/uploads/a/%6De.png',
        ),
      ).toBe(true);
    });

    it('does not manage a url with a malformed encoding', () => {
      expect(
        service.isInFolder('https://files/uploads/a/%E0%A4%A.png', 'a'),
      ).toBe(false);
    });

    it('treats a url with a ./ segment as the same file', () => {
      expect(
        service.isSameFile(
          'https://files/uploads/a/me.png',
          'https://files/uploads/a/./me.png',
        ),
      ).toBe(true);
    });

    it('tells different files apart', () => {
      expect(
        service.isSameFile(
          'https://files/uploads/a/me.png',
          'https://files/uploads/a/you.png',
        ),
      ).toBe(false);
    });

    it('compares urls it cannot read as they are', () => {
      expect(
        service.isSameFile('https://x/me.png', 'https://x/me.png?v=2'),
      ).toBe(false);
    });
  });
});
