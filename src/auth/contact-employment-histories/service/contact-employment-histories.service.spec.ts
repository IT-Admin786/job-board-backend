import { createMock, DeepMocked } from '@golevelup/ts-jest';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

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
    ...overrides,
  } as ContactEmploymentHistoryEntity;
}

describe('ContactEmploymentHistoriesService', () => {
  let service: ContactEmploymentHistoriesService;
  let repository: DeepMocked<ContactEmploymentHistoryRepository>;
  let contactsService: DeepMocked<ContactsService>;
  let schoolsService: DeepMocked<SchoolsService>;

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
      repository.findById.mockResolvedValue(existing);

      await service.updateForContact(CONTACT_ID, EXPERIENCE_ID, {
        title: 'Principal',
      });

      expect(repository.update).toHaveBeenCalledWith(
        existing,
        expect.objectContaining({ title: 'Principal' }),
      );
    });

    it('reports a missing experience as not found', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(
        service.updateForContact(CONTACT_ID, EXPERIENCE_ID, {}),
      ).rejects.toThrow(NotFoundException);
    });

    it('reports another contact’s experience as not found', async () => {
      repository.findById.mockResolvedValue(
        experience({ contactId: OTHER_CONTACT_ID }),
      );

      await expect(
        service.updateForContact(CONTACT_ID, EXPERIENCE_ID, {}),
      ).rejects.toThrow(NotFoundException);
      expect(repository.update).not.toHaveBeenCalled();
    });

    describe('currently working versus to date', () => {
      beforeEach(() => {
        repository.findById.mockResolvedValue(
          experience({ currentlyWorking: true }),
        );
      });

      it('keeps clearing the to date when the flag is omitted', async () => {
        await service.updateForContact(CONTACT_ID, EXPERIENCE_ID, {
          toDate: '2022-12-31',
        });

        expect(repository.update).toHaveBeenCalledWith(
          expect.anything(),
          expect.objectContaining({ toDate: null }),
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
