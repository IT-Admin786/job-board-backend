import { createMock, DeepMocked } from '@golevelup/ts-jest';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { ContactCertificationEntity } from '@/auth/contact-certifications/entity';
import { ContactCertificationRepository } from '@/auth/contact-certifications/repository';
import { ContactsService } from '@/auth/contacts/service';
import { CertificationAreaEntity } from '@/common/certification-areas/entity';
import { CertificationAreasService } from '@/common/certification-areas/service';
import { ContactCertificationsService } from './contact-certifications.service';

const CONTACT_ID = 'contact-1';
const OTHER_CONTACT_ID = 'contact-2';
const CERTIFICATION_ID = 'certification-1';
const AREA_ID = 'area-1';

function certification(
  overrides: Partial<ContactCertificationEntity> = {},
): ContactCertificationEntity {
  return {
    contactCertificationId: CERTIFICATION_ID,
    contactId: CONTACT_ID,
    certificationAreaId: null,
    certificationArea: 'Special Education',
    certificateId: 'CERT-1',
    issueDate: '2020-01-01',
    expirationDate: null,
    doesNotExpire: true,
    address: 'Austin',
    ...overrides,
  } as ContactCertificationEntity;
}

describe('ContactCertificationsService', () => {
  let service: ContactCertificationsService;
  let repository: DeepMocked<ContactCertificationRepository>;
  let contactsService: DeepMocked<ContactsService>;
  let certificationAreasService: DeepMocked<CertificationAreasService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContactCertificationsService,
        {
          provide: ContactCertificationRepository,
          useValue: createMock<ContactCertificationRepository>(),
        },
        { provide: ContactsService, useValue: createMock<ContactsService>() },
        {
          provide: CertificationAreasService,
          useValue: createMock<CertificationAreasService>(),
        },
      ],
    }).compile();

    service = module.get(ContactCertificationsService);
    repository = module.get(ContactCertificationRepository);
    contactsService = module.get(ContactsService);
    certificationAreasService = module.get(CertificationAreasService);

    repository.create.mockImplementation((dto) =>
      Promise.resolve(dto as ContactCertificationEntity),
    );
    repository.update.mockImplementation((entity, dto) =>
      Promise.resolve({ ...entity, ...dto } as ContactCertificationEntity),
    );
    repository.findAllForContact.mockResolvedValue([]);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createForContact', () => {
    it('creates the certification for the session contact', async () => {
      await service.createForContact(CONTACT_ID, {
        certificationArea: 'Reading',
        issueDate: '2020-01-01',
        expirationDate: '2024-01-01',
      });

      expect(contactsService.findOneById).toHaveBeenCalledWith(CONTACT_ID);
      expect(repository.create).toHaveBeenCalledWith({
        contactId: CONTACT_ID,
        certificationArea: 'Reading',
        issueDate: '2020-01-01',
        expirationDate: '2024-01-01',
      });
    });

    it('stores the name of the linked certification area', async () => {
      certificationAreasService.findById.mockResolvedValue({
        certificationAreaId: AREA_ID,
        name: 'Autism',
      } as CertificationAreaEntity);

      await service.createForContact(CONTACT_ID, {
        certificationAreaId: AREA_ID,
        certificationArea: 'Ignored',
      });

      expect(certificationAreasService.findById).toHaveBeenCalledWith(AREA_ID);
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({ certificationArea: 'Autism' }),
      );
    });

    it('rejects an unknown certification area', async () => {
      certificationAreasService.findById.mockRejectedValue(
        new NotFoundException('Certification area not found'),
      );

      await expect(
        service.createForContact(CONTACT_ID, { certificationAreaId: AREA_ID }),
      ).rejects.toThrow(NotFoundException);
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('requires a certification area', async () => {
      await expect(service.createForContact(CONTACT_ID, {})).rejects.toThrow(
        BadRequestException,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('drops the expiration date when it does not expire', async () => {
      await service.createForContact(CONTACT_ID, {
        certificationArea: 'Reading',
        doesNotExpire: true,
        expirationDate: '2024-01-01',
      });

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({ doesNotExpire: true, expirationDate: null }),
      );
    });

    it('rejects an expiration date before the issue date', async () => {
      await expect(
        service.createForContact(CONTACT_ID, {
          certificationArea: 'Reading',
          issueDate: '2024-01-01',
          expirationDate: '2020-01-01',
        }),
      ).rejects.toThrow('Expiration date must be on or after the issue date');
      expect(repository.create).not.toHaveBeenCalled();
    });
  });

  describe('createForContact: duplicates', () => {
    it('rejects a certificate the contact already has, ignoring case', async () => {
      repository.findAllForContact.mockResolvedValue([certification()]);

      await expect(
        service.createForContact(CONTACT_ID, {
          certificationArea: 'special education',
          certificateId: 'cert-1',
        }),
      ).rejects.toThrow(ConflictException);
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('allows a second certificate in the same area', async () => {
      repository.findAllForContact.mockResolvedValue([certification()]);

      await service.createForContact(CONTACT_ID, {
        certificationArea: 'Special Education',
        certificateId: 'CERT-2',
      });

      expect(repository.create).toHaveBeenCalledWith({
        contactId: CONTACT_ID,
        certificationArea: 'Special Education',
        certificateId: 'CERT-2',
      });
    });

    it('does not mistake a separator in a name for a field boundary', async () => {
      repository.findAllForContact.mockResolvedValue([
        certification({
          certificationArea: 'Reading|State',
          certificateId: 'A',
        }),
      ]);

      await service.createForContact(CONTACT_ID, {
        certificationArea: 'Reading',
        certificateId: 'State|A',
      });

      expect(repository.create).toHaveBeenCalledWith({
        contactId: CONTACT_ID,
        certificationArea: 'Reading',
        certificateId: 'State|A',
      });
    });

    it('rejects a second row in the same area without a certificate id', async () => {
      repository.findAllForContact.mockResolvedValue([
        certification({ certificateId: null }),
      ]);

      await expect(
        service.createForContact(CONTACT_ID, {
          certificationArea: 'Special Education',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('updateForContact', () => {
    it('updates the contact’s own certification', async () => {
      const existing = certification({ doesNotExpire: false });
      repository.findById.mockResolvedValue(existing);

      await service.updateForContact(CONTACT_ID, CERTIFICATION_ID, {
        certificateId: 'CERT-2',
      });

      expect(repository.findById).toHaveBeenCalledWith(CERTIFICATION_ID);
      expect(repository.update).toHaveBeenCalledWith(existing, {
        certificateId: 'CERT-2',
      });
    });

    it('rejects a change that repeats another of the contact’s certificates', async () => {
      repository.findById.mockResolvedValue(certification());
      repository.findAllForContact.mockResolvedValue([
        certification(),
        certification({
          contactCertificationId: 'certification-2',
          certificateId: 'CERT-2',
        }),
      ]);

      await expect(
        service.updateForContact(CONTACT_ID, CERTIFICATION_ID, {
          certificateId: 'CERT-2',
        }),
      ).rejects.toThrow(ConflictException);
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('does not count the row being updated as a duplicate', async () => {
      repository.findById.mockResolvedValue(certification());
      repository.findAllForContact.mockResolvedValue([certification()]);

      await service.updateForContact(CONTACT_ID, CERTIFICATION_ID, {
        address: 'Dallas',
      });

      expect(repository.update).toHaveBeenCalledWith(
        expect.objectContaining({
          contactCertificationId: CERTIFICATION_ID,
          certificateId: 'CERT-1',
        }),
        { address: 'Dallas', expirationDate: null },
      );
    });

    it('reports a missing certification as not found', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(
        service.updateForContact(CONTACT_ID, CERTIFICATION_ID, {}),
      ).rejects.toThrow('Certification not found for this candidate');
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('reports another contact’s certification as not found', async () => {
      repository.findById.mockResolvedValue(
        certification({ contactId: OTHER_CONTACT_ID }),
      );

      await expect(
        service.updateForContact(CONTACT_ID, CERTIFICATION_ID, {
          certificateId: 'CERT-2',
        }),
      ).rejects.toThrow('Certification not found for this candidate');
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('rejects an unknown certification area', async () => {
      repository.findById.mockResolvedValue(certification());
      certificationAreasService.findById.mockRejectedValue(
        new NotFoundException('Certification area not found'),
      );

      await expect(
        service.updateForContact(CONTACT_ID, CERTIFICATION_ID, {
          certificationAreaId: AREA_ID,
        }),
      ).rejects.toThrow(NotFoundException);
      expect(repository.update).not.toHaveBeenCalled();
    });
  });

  // Starts from a certification that never expires.
  describe('applyUpdate: doesNotExpire and expiration date', () => {
    const update = (dto: Parameters<typeof service.applyUpdate>[1]) =>
      service.applyUpdate(certification({ doesNotExpire: true }), dto);

    it('omitted: keeps the flag and clears the expiration date', async () => {
      const saved = await update({ expirationDate: '2030-01-01' });

      expect(saved.doesNotExpire).toBe(true);
      expect(saved.expirationDate).toBeNull();
    });

    it('null: saves null and keeps the expiration date', async () => {
      const saved = await update({
        doesNotExpire: null,
        expirationDate: '2030-01-01',
      });

      expect(saved.doesNotExpire).toBeNull();
      expect(saved.expirationDate).toBe('2030-01-01');
    });

    it('false: saves false and keeps the expiration date', async () => {
      const saved = await update({
        doesNotExpire: false,
        expirationDate: '2030-01-01',
      });

      expect(saved.doesNotExpire).toBe(false);
      expect(saved.expirationDate).toBe('2030-01-01');
    });

    it('true: keeps the flag and clears the expiration date', async () => {
      const saved = await update({
        doesNotExpire: true,
        expirationDate: '2030-01-01',
      });

      expect(saved.doesNotExpire).toBe(true);
      expect(saved.expirationDate).toBeNull();
    });

    it('checks the new expiration date against the stored issue date', async () => {
      await expect(
        update({ doesNotExpire: false, expirationDate: '2019-01-01' }),
      ).rejects.toThrow(BadRequestException);
      expect(repository.update).not.toHaveBeenCalled();
    });
  });

  describe('applyUpdate: nullable fields', () => {
    it('leaves omitted fields out of the update', async () => {
      await service.applyUpdate(certification({ doesNotExpire: false }), {});

      expect(repository.update).toHaveBeenCalledWith(expect.anything(), {});
    });

    it('saves an explicit null for nullable fields', async () => {
      const saved = await service.applyUpdate(certification(), {
        certificateId: null,
        address: null,
        issueDate: null,
      });

      expect(saved.certificateId).toBeNull();
      expect(saved.address).toBeNull();
      expect(saved.issueDate).toBeNull();
      expect(saved.certificationArea).toBe('Special Education');
    });

    it('unlinks the area with null and keeps the stored name', async () => {
      const saved = await service.applyUpdate(
        certification({ certificationAreaId: AREA_ID }),
        { certificationAreaId: null },
      );

      expect(certificationAreasService.findById).not.toHaveBeenCalled();
      expect(saved.certificationAreaId).toBeNull();
      expect(saved.certificationArea).toBe('Special Education');
    });
  });

  describe('applyUpdate: certification area link', () => {
    it('drops the area link when only a name is sent', async () => {
      const saved = await service.applyUpdate(
        certification({ certificationAreaId: AREA_ID, doesNotExpire: false }),
        { certificationArea: 'Reading' },
      );

      expect(saved.certificationArea).toBe('Reading');
      expect(saved.certificationAreaId).toBeNull();
    });

    it('keeps the area link when the stored name is resent', async () => {
      const saved = await service.applyUpdate(
        certification({ certificationAreaId: AREA_ID, doesNotExpire: false }),
        { certificationArea: 'Special Education' },
      );

      expect(saved.certificationAreaId).toBe(AREA_ID);
    });

    it('keeps the area link when no name is sent', async () => {
      const saved = await service.applyUpdate(
        certification({ certificationAreaId: AREA_ID, doesNotExpire: false }),
        { certificateId: 'CERT-2' },
      );

      expect(saved.certificationAreaId).toBe(AREA_ID);
    });

    it('takes the name from the catalog when an area id is sent', async () => {
      certificationAreasService.findById.mockResolvedValue({
        certificationAreaId: AREA_ID,
        name: 'Autism',
      } as CertificationAreaEntity);

      const saved = await service.applyUpdate(
        certification({ doesNotExpire: false }),
        { certificationAreaId: AREA_ID, certificationArea: 'Ignored' },
      );

      expect(saved.certificationAreaId).toBe(AREA_ID);
      expect(saved.certificationArea).toBe('Autism');
    });
  });

  describe('upsertMany', () => {
    it('replaces rows with an id and creates rows without one', async () => {
      const existing = certification({ certificationAreaId: AREA_ID });
      repository.findManyForContact.mockResolvedValue([existing]);
      repository.assign.mockImplementation(
        (entity, dto) => ({ ...entity, ...dto }) as ContactCertificationEntity,
      );
      repository.build.mockImplementation(
        (dto) => dto as ContactCertificationEntity,
      );

      await service.upsertMany({
        contactId: CONTACT_ID,
        certifications: [
          { contactCertificationId: CERTIFICATION_ID, certificationArea: 'A' },
          { certificationArea: 'B' },
        ],
      });

      expect(repository.findManyForContact).toHaveBeenCalledWith(CONTACT_ID, [
        CERTIFICATION_ID,
      ]);
      expect(repository.saveMany).toHaveBeenCalledWith(
        [
          expect.objectContaining({
            contactCertificationId: CERTIFICATION_ID,
            certificationAreaId: null,
            certificationArea: 'A',
          }),
          expect.objectContaining({
            contactId: CONTACT_ID,
            certificationArea: 'B',
          }),
        ],
        [CERTIFICATION_ID],
      );
      expect(repository.findAllForContact).toHaveBeenCalledWith(CONTACT_ID);
    });

    it('drops the area link only for a renamed row', async () => {
      repository.findManyForContact.mockResolvedValue([
        certification({ certificationAreaId: AREA_ID }),
        certification({
          contactCertificationId: 'certification-2',
          certificationAreaId: AREA_ID,
        }),
      ]);
      repository.assign.mockImplementation(
        (entity, dto) => ({ ...entity, ...dto }) as ContactCertificationEntity,
      );

      await service.upsertMany({
        contactId: CONTACT_ID,
        certifications: [
          {
            contactCertificationId: CERTIFICATION_ID,
            certificationArea: 'Special Education',
          },
          {
            contactCertificationId: 'certification-2',
            certificationArea: 'Reading',
          },
        ],
      });

      expect(repository.saveMany).toHaveBeenCalledWith(
        [
          expect.objectContaining({ certificationAreaId: AREA_ID }),
          expect.objectContaining({
            certificationAreaId: null,
            certificationArea: 'Reading',
          }),
        ],
        ['certification-2'],
      );
    });

    it('rejects ids that are not the contact’s', async () => {
      repository.findManyForContact.mockResolvedValue([]);

      await expect(
        service.upsertMany({
          contactId: CONTACT_ID,
          certifications: [
            {
              contactCertificationId: CERTIFICATION_ID,
              certificationArea: 'A',
            },
          ],
        }),
      ).rejects.toThrow(NotFoundException);
      expect(repository.saveMany).not.toHaveBeenCalled();
    });

    describe('existing rows merged with omitted fields', () => {
      beforeEach(() => {
        repository.assign.mockImplementation(
          (entity, dto) =>
            ({ ...entity, ...dto }) as ContactCertificationEntity,
        );
      });

      const upsertExisting = (
        stored: Partial<ContactCertificationEntity>,
        item: Record<string, unknown>,
      ) => {
        repository.findManyForContact.mockResolvedValue([
          certification(stored),
        ]);

        return service.upsertMany({
          contactId: CONTACT_ID,
          certifications: [
            { contactCertificationId: CERTIFICATION_ID, ...item },
          ],
        });
      };

      it('clears the expiration date when the stored row does not expire', async () => {
        await upsertExisting(
          { doesNotExpire: true },
          { certificationArea: 'A', expirationDate: '2030-01-01' },
        );

        expect(repository.saveMany).toHaveBeenCalledWith(
          [
            expect.objectContaining({
              doesNotExpire: true,
              expirationDate: null,
            }),
          ],
          [CERTIFICATION_ID],
        );
      });

      it('checks a new expiration date against the stored issue date', async () => {
        await expect(
          upsertExisting(
            { doesNotExpire: false, issueDate: new Date('2020-01-01') },
            { certificationArea: 'A', expirationDate: '2019-01-01' },
          ),
        ).rejects.toThrow('Certification 1: Expiration date');
        expect(repository.saveMany).not.toHaveBeenCalled();
      });

      it('checks a new issue date against the stored expiration date', async () => {
        await expect(
          upsertExisting(
            { doesNotExpire: false, expirationDate: new Date('2021-01-01') },
            { certificationArea: 'A', issueDate: '2022-01-01' },
          ),
        ).rejects.toThrow('Certification 1: Expiration date');
      });

      it('unlinks the area with null and keeps the stored name', async () => {
        await upsertExisting(
          { certificationAreaId: AREA_ID },
          { certificationAreaId: null },
        );

        expect(repository.saveMany).toHaveBeenCalledWith(
          [
            expect.objectContaining({
              certificationAreaId: null,
              certificationArea: 'Special Education',
            }),
          ],
          [],
        );
      });
    });

    it('rejects two rows with the same certificate', async () => {
      repository.build.mockImplementation(
        (dto) => dto as ContactCertificationEntity,
      );

      await expect(
        service.upsertMany({
          contactId: CONTACT_ID,
          certifications: [
            { certificationArea: 'A', certificateId: 'X' },
            { certificationArea: 'a', certificateId: 'x' },
          ],
        }),
      ).rejects.toThrow('Certification 2: This certificate is already added');
      expect(repository.saveMany).not.toHaveBeenCalled();
    });

    it('rejects a new row that repeats a stored row not in the batch', async () => {
      repository.build.mockImplementation(
        (dto) => dto as ContactCertificationEntity,
      );
      repository.findAllForContact.mockResolvedValue([certification()]);

      await expect(
        service.upsertMany({
          contactId: CONTACT_ID,
          certifications: [
            { certificationArea: 'Special Education', certificateId: 'CERT-1' },
          ],
        }),
      ).rejects.toThrow(ConflictException);
      expect(repository.saveMany).not.toHaveBeenCalled();
    });

    it('allows a new row to take the certificate a replaced row gives up', async () => {
      repository.findManyForContact.mockResolvedValue([certification()]);
      repository.findAllForContact.mockResolvedValue([certification()]);
      // Mutates the stored row, as the real merge does, so the expected
      // releaseIds depend on the keys being taken before the merge.
      repository.assign.mockImplementation((entity, dto) =>
        Object.assign(entity, dto),
      );
      repository.build.mockImplementation(
        (dto) => dto as ContactCertificationEntity,
      );

      await service.upsertMany({
        contactId: CONTACT_ID,
        certifications: [
          {
            contactCertificationId: CERTIFICATION_ID,
            certificationArea: 'Special Education',
            certificateId: 'CERT-2',
          },
          { certificationArea: 'Special Education', certificateId: 'CERT-1' },
        ],
      });

      expect(repository.saveMany).toHaveBeenCalledWith(
        [
          expect.objectContaining({
            contactCertificationId: CERTIFICATION_ID,
            certificateId: 'CERT-2',
          }),
          expect.objectContaining({
            contactId: CONTACT_ID,
            certificateId: 'CERT-1',
          }),
        ],
        [CERTIFICATION_ID],
      );
    });

    it('releases both certificates when two stored rows swap them', async () => {
      repository.findManyForContact.mockResolvedValue([
        certification(),
        certification({
          contactCertificationId: 'certification-2',
          certificateId: 'CERT-2',
        }),
      ]);
      repository.findAllForContact.mockResolvedValue([
        certification(),
        certification({
          contactCertificationId: 'certification-2',
          certificateId: 'CERT-2',
        }),
      ]);
      // Mutates the stored row, as the real merge does, so the expected
      // releaseIds depend on the keys being taken before the merge.
      repository.assign.mockImplementation((entity, dto) =>
        Object.assign(entity, dto),
      );

      await service.upsertMany({
        contactId: CONTACT_ID,
        certifications: [
          {
            contactCertificationId: CERTIFICATION_ID,
            certificationArea: 'Special Education',
            certificateId: 'CERT-2',
          },
          {
            contactCertificationId: 'certification-2',
            certificationArea: 'Special Education',
            certificateId: 'CERT-1',
          },
        ],
      });

      expect(repository.saveMany).toHaveBeenCalledWith(
        [
          expect.objectContaining({
            contactCertificationId: CERTIFICATION_ID,
            certificateId: 'CERT-2',
          }),
          expect.objectContaining({
            contactCertificationId: 'certification-2',
            certificateId: 'CERT-1',
          }),
        ],
        [CERTIFICATION_ID, 'certification-2'],
      );
    });

    it('validates every row before writing anything', async () => {
      await expect(
        service.upsertMany({
          contactId: CONTACT_ID,
          certifications: [{ certificationArea: 'A' }, {}],
        }),
      ).rejects.toThrow('Certification 2:');
      expect(repository.saveMany).not.toHaveBeenCalled();
    });
  });
});
