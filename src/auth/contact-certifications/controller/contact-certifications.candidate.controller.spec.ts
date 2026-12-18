import { createMock } from '@golevelup/ts-jest';
import {
  BadRequestException,
  NotFoundException,
  ParseUUIDPipe,
  PipeTransform,
} from '@nestjs/common';
import { GUARDS_METADATA, ROUTE_ARGS_METADATA } from '@nestjs/common/constants';
import { Test, TestingModule } from '@nestjs/testing';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import {
  CreateCandidateCertificationDto,
  UpdateContactCertificationDto,
} from '@/auth/contact-certifications/dto';
import { ContactCertificationEntity } from '@/auth/contact-certifications/entity';
import { ContactCertificationsService } from '@/auth/contact-certifications/service';
import { ContactEntity } from '@/auth/contacts/entity';
import { ContactJwtAuthGuard } from '@/shared/modules/authentication/guard';
import { ContactCertificationsCandidateController } from './contact-certifications.candidate.controller';

const CERTIFICATION_ID = '3f1c2b4a-5d6e-4f70-8a9b-0c1d2e3f4a5b';

describe('ContactCertificationsCandidateController', () => {
  let controller: ContactCertificationsCandidateController;
  let service: ContactCertificationsService;

  const contact = { contactId: 'contact-1' } as ContactEntity;
  const data = {
    contactCertificationId: CERTIFICATION_ID,
  } as ContactCertificationEntity;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ContactCertificationsCandidateController],
      providers: [
        {
          provide: ContactCertificationsService,
          useValue: createMock<ContactCertificationsService>(),
        },
      ],
    }).compile();

    controller = module.get(ContactCertificationsCandidateController);
    service = module.get(ContactCertificationsService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('is protected by the contact auth guard', () => {
    const guards = Reflect.getMetadata(
      GUARDS_METADATA,
      ContactCertificationsCandidateController,
    ) as unknown[];

    expect(guards).toContain(ContactJwtAuthGuard);
  });

  it('creates a certification for the current contact', async () => {
    const dto = { certificationArea: 'Reading' };
    const spy = jest.spyOn(service, 'createForContact').mockResolvedValue(data);

    await expect(controller.create(contact, dto)).resolves.toEqual({
      success: true,
      message: 'Certification created successfully',
      data,
    });
    expect(spy).toHaveBeenCalledWith('contact-1', dto);
  });

  it('updates a certification of the current contact', async () => {
    const dto = { certificateId: null };
    const spy = jest.spyOn(service, 'updateForContact').mockResolvedValue(data);

    await expect(
      controller.update(contact, CERTIFICATION_ID, dto),
    ).resolves.toEqual({
      success: true,
      message: 'Certification updated successfully',
      data,
    });
    expect(spy).toHaveBeenCalledWith('contact-1', CERTIFICATION_ID, dto);
  });

  it('passes on not found for another contact’s certification', async () => {
    jest
      .spyOn(service, 'updateForContact')
      .mockRejectedValue(new NotFoundException());

    await expect(
      controller.update(contact, CERTIFICATION_ID, {}),
    ).rejects.toThrow(NotFoundException);
  });

  it('binds a UUID pipe to the update route certificationId', async () => {
    const args = Reflect.getMetadata(
      ROUTE_ARGS_METADATA,
      ContactCertificationsCandidateController,
      'update',
    ) as Record<string, { data?: string; pipes: PipeTransform[] }>;
    const param = Object.values(args).find(
      (arg) => arg.data === 'certificationId',
    );
    const metadata = { type: 'param', data: 'certificationId' } as const;

    const [pipe] = param?.pipes ?? [];

    expect(param?.pipes).toHaveLength(1);
    expect(pipe).toBeInstanceOf(ParseUUIDPipe);

    await expect(
      (pipe as ParseUUIDPipe).transform('not-a-uuid', metadata),
    ).rejects.toThrow(BadRequestException);
    await expect(
      (pipe as ParseUUIDPipe).transform(CERTIFICATION_ID, metadata),
    ).resolves.toBe(CERTIFICATION_ID);
  });

  // Mirrors the global ValidationPipe (whitelist, forbidNonWhitelisted).
  const errorsFor = async (
    dtoClass: new () => object,
    body: Record<string, unknown>,
  ) =>
    (
      await validate(plainToInstance(dtoClass, body), {
        whitelist: true,
        forbidNonWhitelisted: true,
      })
    ).map((error) => error.property);

  describe('create body validation', () => {
    it('accepts a certification', async () => {
      await expect(
        errorsFor(CreateCandidateCertificationDto, {
          certificationArea: 'Reading',
          issueDate: '2020-01-01',
          doesNotExpire: true,
        }),
      ).resolves.toEqual([]);
    });

    it('rejects a contactId in the body', async () => {
      await expect(
        errorsFor(CreateCandidateCertificationDto, {
          contactId: '7a1d2f9e-3c4b-4e5f-8a6b-1c2d3e4f5a6b',
          certificationArea: 'Reading',
        }),
      ).resolves.toEqual(['contactId']);
    });

    it.each([
      ['an invalid area id', { certificationAreaId: 'nope' }],
      ['an invalid issue date', { issueDate: 'yesterday' }],
      ['a non-boolean doesNotExpire', { doesNotExpire: 'maybe' }],
    ])('rejects %s', async (_, body) => {
      await expect(
        errorsFor(CreateCandidateCertificationDto, {
          certificationArea: 'Reading',
          ...body,
        }),
      ).resolves.toHaveLength(1);
    });
  });

  describe('update body validation', () => {
    it('accepts an empty body: omitted fields are kept', async () => {
      await expect(
        errorsFor(UpdateContactCertificationDto, {}),
      ).resolves.toEqual([]);
    });

    it('rejects a contactId in the body', async () => {
      await expect(
        errorsFor(UpdateContactCertificationDto, {
          contactId: '7a1d2f9e-3c4b-4e5f-8a6b-1c2d3e4f5a6b',
        }),
      ).resolves.toEqual(['contactId']);
    });

    it('rejects null for the non-nullable certificationArea', async () => {
      await expect(
        errorsFor(UpdateContactCertificationDto, { certificationArea: null }),
      ).resolves.toEqual(['certificationArea']);
    });

    it('rejects an empty certificationArea', async () => {
      await expect(
        errorsFor(UpdateContactCertificationDto, { certificationArea: '' }),
      ).resolves.toEqual(['certificationArea']);
    });

    it('accepts null for nullable fields', async () => {
      await expect(
        errorsFor(UpdateContactCertificationDto, {
          certificationAreaId: null,
          certificateId: null,
          issueDate: null,
          expirationDate: null,
          doesNotExpire: null,
          address: null,
        }),
      ).resolves.toEqual([]);
    });
  });
});
