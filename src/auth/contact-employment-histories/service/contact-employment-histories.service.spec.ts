import { createMock, DeepMocked } from '@golevelup/ts-jest';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { EntityManager } from 'typeorm';

import { ContactEmploymentHistoryEntity } from '@/auth/contact-employment-histories/entity';
import { ContactEmploymentHistoryRepository } from '@/auth/contact-employment-histories/repository';
import { ContactsService } from '@/auth/contacts/service';
import { SchoolEntity } from '@/school/schools/entity';
import { SchoolsService } from '@/school/schools/service';
import { ContactEmploymentHistoriesService } from './contact-employment-histories.service';

const CONTACT_ID = 'contact-1';
const OTHER_CONTACT_ID = 'contact-2';
const EXPERIENCE_ID = 'experience-1';
const SCHOOL_ID = 'school-1';
const UPDATED_AT = new Date('2025-02-02T10:00:00.123Z');

function experience(
  overrides: Partial<ContactEmploymentHistoryEntity> = {},
): ContactEmploymentHistoryEntity {
  return {
    contactEmploymentHistoryId: EXPERIENCE_ID,
    contactId: CONTACT_ID,
    schoolId: SCHOOL_ID,
    schoolName: 'Campbell Elementary School',
    title: 'Science Teacher',
    fromDate: new Date('2020-01-01'),
    toDate: null,
    currentlyWorking: true,
    canContactEmployer: true,
    updatedAt: UPDATED_AT,
    ...overrides,
  } as ContactEmploymentHistoryEntity;
}

describe('ContactEmploymentHistoriesService', () => {
  let service: ContactEmploymentHistoriesService;
  let repository: DeepMocked<ContactEmploymentHistoryRepository>;
  let contactsService: DeepMocked<ContactsService>;
  let schoolsService: DeepMocked<SchoolsService>;
  const manager = {} as EntityManager;

  // The row withLockedEmploymentHistory hands to the update, as locked.
  const lockRow = (row: ContactEmploymentHistoryEntity | null) =>
    repository.withLockedEmploymentHistory.mockImplementation((_id, work) =>
      work(row, manager),
    );

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContactEmploymentHistoriesService,
        {
          provide: ContactEmploymentHistoryRepository,
          useValue: createMock<ContactEmploymentHistoryRepository>(),
        },
        { provide: ContactsService, useValue: createMock<ContactsService>() },
        { provide: SchoolsService, useValue: createMock<SchoolsService>() },
      ],
    }).compile();

    service = module.get(ContactEmploymentHistoriesService);
    repository = module.get(ContactEmploymentHistoryRepository);
    contactsService = module.get(ContactsService);
    schoolsService = module.get(SchoolsService);

    repository.create.mockImplementation((dto) =>
      Promise.resolve(dto as unknown as ContactEmploymentHistoryEntity),
    );
    repository.update.mockImplementation((entity, dto) =>
      Promise.resolve({ ...entity, ...dto } as ContactEmploymentHistoryEntity),
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createForContact', () => {
    const dto = {
      title: 'Science Teacher',
      fromDate: '2020-01-01',
    };

    it('saves the experience for the session contact', async () => {
      await service.createForContact(CONTACT_ID, {
        ...dto,
        schoolName: 'Campbell Elementary School',
      });

      expect(contactsService.findOneById).toHaveBeenCalledWith(CONTACT_ID);
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          contactId: CONTACT_ID,
          schoolName: 'Campbell Elementary School',
        }),
      );
    });

    it('takes the school name from schoolId when none is sent', async () => {
      schoolsService.findById.mockResolvedValue({
        name: 'Lincoln High',
      } as SchoolEntity);

      await service.createForContact(CONTACT_ID, {
        ...dto,
        schoolId: SCHOOL_ID,
      });

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({ schoolName: 'Lincoln High' }),
      );
    });

    it('checks a sent schoolId even when schoolName is sent', async () => {
      schoolsService.findById.mockRejectedValue(new NotFoundException());

      await expect(
        service.createForContact(CONTACT_ID, {
          ...dto,
          schoolId: SCHOOL_ID,
          schoolName: 'My School',
        }),
      ).rejects.toThrow(NotFoundException);
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('keeps a sent schoolName over the school’s name', async () => {
      schoolsService.findById.mockResolvedValue({
        name: 'Lincoln High',
      } as SchoolEntity);

      await service.createForContact(CONTACT_ID, {
        ...dto,
        schoolId: SCHOOL_ID,
        schoolName: 'My School',
      });

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          schoolId: SCHOOL_ID,
          schoolName: 'My School',
        }),
      );
    });

    it('rejects an experience without a school', async () => {
      await expect(service.createForContact(CONTACT_ID, dto)).rejects.toThrow(
        BadRequestException,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('clears the to date when currently working', async () => {
      await service.createForContact(CONTACT_ID, {
        ...dto,
        schoolName: 'Campbell Elementary School',
        toDate: '2019-01-01',
        currentlyWorking: true,
      });

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({ toDate: null }),
      );
    });

    it('rejects a to date before the from date', async () => {
      await expect(
        service.createForContact(CONTACT_ID, {
          ...dto,
          schoolName: 'Campbell Elementary School',
          toDate: '2019-01-01',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('updateForContact', () => {
    it('updates the contact’s own experience', async () => {
      const existing = experience();
      lockRow(existing);

      await service.updateForContact(CONTACT_ID, EXPERIENCE_ID, {
        title: 'Principal',
      });

      expect(repository.update).toHaveBeenCalledWith(
        existing,
        expect.objectContaining({ title: 'Principal' }),
        manager,
      );
    });

    it('checks a sent schoolId even when schoolName is sent', async () => {
      lockRow(experience());
      schoolsService.findById.mockRejectedValue(new NotFoundException());

      await expect(
        service.updateForContact(CONTACT_ID, EXPERIENCE_ID, {
          schoolId: SCHOOL_ID,
          schoolName: 'My School',
        }),
      ).rejects.toThrow(NotFoundException);
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('reports a missing experience as not found', async () => {
      lockRow(null);

      await expect(
        service.updateForContact(CONTACT_ID, EXPERIENCE_ID, {}),
      ).rejects.toThrow(NotFoundException);
    });

    it('reports another contact’s experience as not found', async () => {
      lockRow(experience({ contactId: OTHER_CONTACT_ID }));

      await expect(
        service.updateForContact(CONTACT_ID, EXPERIENCE_ID, {}),
      ).rejects.toThrow(NotFoundException);
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('reads, checks and saves inside the row lock', async () => {
      lockRow(experience());

      await service.updateForContact(CONTACT_ID, EXPERIENCE_ID, {
        title: 'Principal',
      });

      expect(repository.withLockedEmploymentHistory).toHaveBeenCalledWith(
        EXPERIENCE_ID,
        expect.any(Function),
      );
      expect(repository.findById).not.toHaveBeenCalled();
    });

    describe('stale update protection', () => {
      beforeEach(() => {
        lockRow(experience());
      });

      it('saves when lastUpdatedAt matches the stored version', async () => {
        await service.updateForContact(CONTACT_ID, EXPERIENCE_ID, {
          title: 'Principal',
          lastUpdatedAt: UPDATED_AT.toISOString(),
        });

        expect(repository.update).toHaveBeenCalledWith(
          expect.anything(),
          expect.objectContaining({ title: 'Principal' }),
          manager,
        );
        // The version token is checked, never saved.
        expect(repository.update.mock.calls[0][1]).not.toHaveProperty(
          'lastUpdatedAt',
        );
      });

      it('rejects a stale lastUpdatedAt with a conflict', async () => {
        await expect(
          service.updateForContact(CONTACT_ID, EXPERIENCE_ID, {
            title: 'Principal',
            lastUpdatedAt: '2025-02-01T10:00:00.000Z',
          }),
        ).rejects.toThrow(ConflictException);
        expect(repository.update).not.toHaveBeenCalled();
      });

      it('rejects a lastUpdatedAt for a never-updated row', async () => {
        lockRow(experience({ updatedAt: null }));

        await expect(
          service.updateForContact(CONTACT_ID, EXPERIENCE_ID, {
            lastUpdatedAt: UPDATED_AT.toISOString(),
          }),
        ).rejects.toThrow(ConflictException);
      });

      it('saves without lastUpdatedAt, as existing clients do', async () => {
        await service.updateForContact(CONTACT_ID, EXPERIENCE_ID, {
          title: 'Principal',
        });

        expect(repository.update).toHaveBeenCalled();
      });

      it('checks ownership before the version', async () => {
        lockRow(experience({ contactId: OTHER_CONTACT_ID }));

        await expect(
          service.updateForContact(CONTACT_ID, EXPERIENCE_ID, {
            lastUpdatedAt: '2025-02-01T10:00:00.000Z',
          }),
        ).rejects.toThrow(NotFoundException);
      });
    });

    // Two overlapping edits made from the same read: the lock serialises
    // them, so the second is checked against the row the first committed.
    describe('overlapping updates', () => {
      let stored: ContactEmploymentHistoryEntity;

      beforeEach(() => {
        stored = experience({
          currentlyWorking: false,
          fromDate: new Date('2020-01-01'),
          toDate: new Date('2022-12-31'),
        });
        let queue = Promise.resolve();
        repository.withLockedEmploymentHistory.mockImplementation(
          (_id, work) => {
            const run = queue.then(() => work({ ...stored }, manager));
            queue = run.then(
              () => undefined,
              () => undefined,
            );
            return run;
          },
        );
        repository.update.mockImplementation((entity, dto) => {
          stored = {
            ...entity,
            ...dto,
            updatedAt: new Date(
              (stored.updatedAt ?? UPDATED_AT).getTime() + 1000,
            ),
          } as ContactEmploymentHistoryEntity;
          return Promise.resolve(stored);
        });
      });

      it('rejects the second edit when it was made from a stale read', async () => {
        const lastUpdatedAt = UPDATED_AT.toISOString();

        const results = await Promise.allSettled([
          service.updateForContact(CONTACT_ID, EXPERIENCE_ID, {
            toDate: '2021-06-30',
            lastUpdatedAt,
          }),
          service.update(EXPERIENCE_ID, {
            title: 'Principal',
            lastUpdatedAt,
          }),
        ]);

        expect(results[0].status).toBe('fulfilled');
        expect(results[1].status).toBe('rejected');
        expect((results[1] as PromiseRejectedResult).reason).toBeInstanceOf(
          ConflictException,
        );
        expect(stored.title).toBe('Science Teacher');
      });

      it('validates the second edit against the committed date range', async () => {
        const results = await Promise.allSettled([
          service.update(EXPERIENCE_ID, { toDate: '2021-01-01' }),
          service.updateForContact(CONTACT_ID, EXPERIENCE_ID, {
            fromDate: '2021-06-01',
          }),
        ]);

        expect(results[0].status).toBe('fulfilled');
        expect(results[1].status).toBe('rejected');
        expect((results[1] as PromiseRejectedResult).reason).toBeInstanceOf(
          BadRequestException,
        );
        expect(stored.fromDate).toEqual(new Date('2020-01-01'));
      });

      it('keeps the other writer’s fields when versions are not sent', async () => {
        await Promise.all([
          service.update(EXPERIENCE_ID, { title: 'Principal' }),
          service.updateForContact(CONTACT_ID, EXPERIENCE_ID, {
            description: 'Taught science',
          }),
        ]);

        expect(stored).toMatchObject({
          title: 'Principal',
          description: 'Taught science',
        });
      });
    });

    describe('currently working versus to date', () => {
      beforeEach(() => {
        lockRow(experience({ currentlyWorking: true }));
      });

      it('keeps clearing the to date when the flag is omitted', async () => {
        await service.updateForContact(CONTACT_ID, EXPERIENCE_ID, {
          toDate: '2022-12-31',
        });

        expect(repository.update).toHaveBeenCalledWith(
          expect.anything(),
          expect.objectContaining({ toDate: null }),
          manager,
        );
      });

      it.each([null, false])(
        'keeps the sent to date when the flag is %s',
        async (currentlyWorking) => {
          await service.updateForContact(CONTACT_ID, EXPERIENCE_ID, {
            currentlyWorking,
            toDate: '2022-12-31',
          });

          expect(repository.update).toHaveBeenCalledWith(
            expect.anything(),
            expect.objectContaining({ currentlyWorking, toDate: '2022-12-31' }),
            manager,
          );
        },
      );

      it('checks the date range against a null flag', async () => {
        await expect(
          service.updateForContact(CONTACT_ID, EXPERIENCE_ID, {
            currentlyWorking: null,
            toDate: '2019-01-01',
          }),
        ).rejects.toThrow(BadRequestException);
      });
    });
  });
});
