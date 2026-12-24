import { createMock, DeepMocked } from '@golevelup/ts-jest';
import { ConflictException } from '@nestjs/common';
import { Queue } from 'bullmq';
import { EntityManager } from 'typeorm';

import { ProfileImageCleanupEntity } from '@/auth/profile-image-cleanups/entity';
import { ProfileImageCleanupRepository } from '@/auth/profile-image-cleanups/repository';
import { FileUploadService } from '@/shared/modules/file-upload';
import { LocalStorageProvider } from '@/shared/modules/file-upload/providers';
import {
  FileStorageProvider,
  ProfileImageCleanupStatusEnum,
} from '@/shared/types';
import { ProfileImageCleanupsService } from './profile-image-cleanups.service';

const { PENDING, RETAINED, DELETING, DELETED } = ProfileImageCleanupStatusEnum;

describe('ProfileImageCleanupsService', () => {
  const urlOf = (path: string) => `https://files/uploads/${path}`;
  // A's image, in A's profile image folder.
  const imageX = urlOf('candidates/contact-a/profile-images/x.png');
  const keyX = 'candidates/contact-a/profile-images/x.png';
  const manager = createMock<EntityManager>();
  let repository: DeepMocked<ProfileImageCleanupRepository>;
  let provider: FileStorageProvider;
  let service: ProfileImageCleanupsService;
  // Whether the claim's transaction is open.
  let inTransaction: boolean;

  const cleanup = (fields: Partial<ProfileImageCleanupEntity> = {}) =>
    ({
      cleanupId: 'cleanup-x',
      fileKey: keyX,
      fileUrl: imageX,
      ownerContactId: 'contact-a',
      status: PENDING,
      attempts: 0,
      ...fields,
    }) as ProfileImageCleanupEntity;

  beforeEach(() => {
    repository = createMock<ProfileImageCleanupRepository>();
    repository.transaction.mockImplementation(async (work) => {
      inTransaction = true;
      try {
        return await work(manager);
      } finally {
        inTransaction = false;
      }
    });
    repository.findProfileUrlsContaining.mockResolvedValue([]);
    // The real key and folder rules of local storage; only deletion is mocked.
    provider = Object.assign(
      Object.create(LocalStorageProvider.prototype) as FileStorageProvider,
      { urlPrefix: 'https://files/uploads/', basePath: '/srv/uploads' },
    );
    jest.spyOn(provider, 'delete').mockResolvedValue();
    service = new ProfileImageCleanupsService(
      repository,
      new FileUploadService(provider),
      createMock<Queue>(),
    );
  });

  describe('recordDisplaced', () => {
    it("records an image in the contact's own folder, with the contact as owner", async () => {
      await service.recordDisplaced(manager, imageX, 'contact-a');

      expect(repository.enqueue).toHaveBeenCalledWith(manager, {
        fileKey: keyX,
        fileUrl: imageX,
        ownerContactId: 'contact-a',
      });
    });

    it("only makes due again an image in another contact's folder", async () => {
      await service.recordDisplaced(manager, `${imageX}?v=2`, 'contact-b');

      expect(repository.enqueue).not.toHaveBeenCalled();
      expect(repository.requeueRetained).toHaveBeenCalledWith(manager, keyX);
    });

    it('records nothing for an image this storage does not hold', async () => {
      await service.recordDisplaced(
        manager,
        'https://example.com/me.png',
        'contact-a',
      );

      expect(repository.enqueue).not.toHaveBeenCalled();
      expect(repository.requeueRetained).not.toHaveBeenCalled();
    });
  });

  describe('reserveForAssignment', () => {
    it.each([DELETING, DELETED])('refuses a %s image', async (status) => {
      repository.findForUpdate.mockResolvedValue(cleanup({ status }));

      await expect(
        service.reserveForAssignment(manager, imageX),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(repository.markRetained).not.toHaveBeenCalled();
    });

    it.each([PENDING, RETAINED])(
      'keeps a %s image, found by another spelling of its url',
      async (status) => {
        repository.findForUpdate.mockResolvedValue(cleanup({ status }));

        await service.reserveForAssignment(
          manager,
          urlOf('candidates/contact-a/profile-images/./x.png#top'),
        );

        expect(repository.findForUpdate).toHaveBeenCalledWith(manager, keyX);
        expect(repository.markRetained).toHaveBeenCalledWith(
          manager,
          'cleanup-x',
        );
      },
    );

    it('does nothing for an image without a cleanup', async () => {
      repository.findForUpdate.mockResolvedValue(null);

      await service.reserveForAssignment(manager, imageX);

      expect(repository.markRetained).not.toHaveBeenCalled();
    });
  });

  describe('processDue', () => {
    it.each([
      ['the same url', imageX],
      ['a query suffix', `${imageX}?v=2`],
      ['an encoded name', urlOf('candidates/contact-a/profile-images/%78.png')],
      ['a ./ segment', urlOf('candidates/contact-a/./profile-images/x.png')],
    ])('keeps an image a contact still uses under %s', async (_, usedUrl) => {
      repository.lockDue.mockResolvedValue([cleanup()]);
      repository.findProfileUrlsContaining.mockResolvedValue([usedUrl]);

      await service.processDue();

      expect(repository.findProfileUrlsContaining).toHaveBeenCalledWith(
        manager,
        'x.png',
      );
      expect(repository.markRetained).toHaveBeenCalledWith(
        manager,
        'cleanup-x',
      );
      expect(provider.delete).not.toHaveBeenCalled();
    });

    it('does not count another file with a similar name as a use', async () => {
      repository.lockDue.mockResolvedValue([cleanup()]);
      repository.findProfileUrlsContaining.mockResolvedValue([
        urlOf('candidates/contact-b/profile-images/x.png'),
      ]);

      await service.processDue();

      expect(provider.delete).toHaveBeenCalledWith(keyX);
    });

    it('claims an unused image, then deletes it after the claim commits', async () => {
      let deletedInTransaction: boolean | undefined;
      jest.spyOn(provider, 'delete').mockImplementation(() => {
        deletedInTransaction = inTransaction;
        return Promise.resolve();
      });
      repository.lockDue.mockResolvedValue([cleanup()]);

      await expect(service.processDue()).resolves.toBe(1);

      expect(repository.markDeleting).toHaveBeenCalledWith(
        manager,
        'cleanup-x',
        expect.any(Number),
      );
      expect(provider.delete).toHaveBeenCalledWith(keyX);
      expect(deletedInTransaction).toBe(false);
      expect(repository.complete).toHaveBeenCalledWith('cleanup-x');
    });

    it("never deletes a file outside its owner's folder", async () => {
      repository.lockDue.mockResolvedValue([
        cleanup({ ownerContactId: 'contact-b' }),
      ]);

      await service.processDue();

      expect(provider.delete).not.toHaveBeenCalled();
      expect(repository.delete).toHaveBeenCalledWith(manager, 'cleanup-x');
    });

    it('keeps a failed deletion for a later retry, backing off', async () => {
      jest
        .spyOn(provider, 'delete')
        .mockRejectedValue(new Error('storage down'));
      repository.lockDue.mockResolvedValue([cleanup({ attempts: 2 })]);

      await service.processDue();

      expect(repository.complete).not.toHaveBeenCalled();
      expect(repository.fail).toHaveBeenCalledWith(
        'cleanup-x',
        'storage down',
        4 * 60_000,
      );
    });

    it('does nothing when nothing is due', async () => {
      repository.lockDue.mockResolvedValue([]);

      await expect(service.processDue()).resolves.toBe(0);
      expect(provider.delete).not.toHaveBeenCalled();
    });
  });
});
