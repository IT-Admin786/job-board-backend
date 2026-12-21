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
  CreateCandidateEmploymentHistoryDto,
  UpdateContactEmploymentHistoryDto,
} from '@/auth/contact-employment-histories/dto';
import { ContactEmploymentHistoryEntity } from '@/auth/contact-employment-histories/entity';
import { ContactEmploymentHistoriesService } from '@/auth/contact-employment-histories/service';
import { ContactEntity } from '@/auth/contacts/entity';
import {
  ContactJwtAuthGuard,
  TrustedOriginGuard,
} from '@/shared/modules/authentication/guard';
import { ContactEmploymentHistoriesCandidateController } from './contact-employment-histories.candidate.controller';

const EXPERIENCE_ID = '3f1c2b4a-5d6e-4f70-8a9b-0c1d2e3f4a5b';
const BODY_CONTACT_ID = '7a1d2f9e-3c4b-4e5f-8a6b-1c2d3e4f5a6b';

describe('ContactEmploymentHistoriesCandidateController', () => {
  let controller: ContactEmploymentHistoriesCandidateController;
  let service: ContactEmploymentHistoriesService;

  const contact = { contactId: 'contact-1' } as ContactEntity;
  const data = {
    contactEmploymentHistoryId: EXPERIENCE_ID,
  } as ContactEmploymentHistoryEntity;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ContactEmploymentHistoriesCandidateController],
      providers: [
        {
          provide: ContactEmploymentHistoriesService,
          useValue: createMock<ContactEmploymentHistoriesService>(),
        },
      ],
    }).compile();

    controller = module.get(ContactEmploymentHistoriesCandidateController);
    service = module.get(ContactEmploymentHistoriesService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('is protected by the contact auth and trusted origin guards', () => {
    const guards = Reflect.getMetadata(
      GUARDS_METADATA,
      ContactEmploymentHistoriesCandidateController,
    ) as unknown[];

    expect(guards).toEqual([ContactJwtAuthGuard, TrustedOriginGuard]);
  });

  it('creates an experience for the current contact', async () => {
    const dto = {
      schoolName: 'Campbell Elementary School',
      title: 'Science Teacher',
      fromDate: '2020-01-01',
    };
    const spy = jest.spyOn(service, 'createForContact').mockResolvedValue(data);

    await expect(controller.create(contact, dto)).resolves.toEqual({
      success: true,
      message: 'Experience created successfully',
      data,
    });
    expect(spy).toHaveBeenCalledWith('contact-1', dto);
  });

  it('updates an experience of the current contact', async () => {
    const dto = { description: null };
    const spy = jest.spyOn(service, 'updateForContact').mockResolvedValue(data);

    await expect(
      controller.update(contact, EXPERIENCE_ID, dto),
    ).resolves.toEqual({
      success: true,
      message: 'Experience updated successfully',
      data,
    });
    expect(spy).toHaveBeenCalledWith('contact-1', EXPERIENCE_ID, dto);
  });

  it('passes on not found for a missing or another contact’s experience', async () => {
    jest
      .spyOn(service, 'updateForContact')
      .mockRejectedValue(new NotFoundException());

    await expect(controller.update(contact, EXPERIENCE_ID, {})).rejects.toThrow(
      NotFoundException,
    );
  });

  it('binds a UUID pipe to the update route id', async () => {
    const args = Reflect.getMetadata(
      ROUTE_ARGS_METADATA,
      ContactEmploymentHistoriesCandidateController,
      'update',
    ) as Record<string, { data?: string; pipes: PipeTransform[] }>;
    const param = Object.values(args).find((arg) => arg.pipes.length > 0);
    const [pipe] = param?.pipes ?? [];
    const metadata = { type: 'param', data: param?.data } as const;

    expect(param?.data).toBe('experienceId');
    expect(param?.pipes).toHaveLength(1);
    expect(pipe).toBeInstanceOf(ParseUUIDPipe);
    await expect(
      (pipe as ParseUUIDPipe).transform('not-a-uuid', metadata),
    ).rejects.toThrow(BadRequestException);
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
    const body = {
      schoolName: 'Campbell Elementary School',
      title: 'Science Teacher',
      fromDate: '2020-01-01',
    };

    it('accepts an experience', async () => {
      await expect(
        errorsFor(CreateCandidateEmploymentHistoryDto, body),
      ).resolves.toEqual([]);
    });

    it('rejects a contactId in the body', async () => {
      await expect(
        errorsFor(CreateCandidateEmploymentHistoryDto, {
          ...body,
          contactId: BODY_CONTACT_ID,
        }),
      ).resolves.toEqual(['contactId']);
    });
  });

  describe('update body validation', () => {
    it('accepts an empty body: omitted fields are kept', async () => {
      await expect(
        errorsFor(UpdateContactEmploymentHistoryDto, {}),
      ).resolves.toEqual([]);
    });

    it('rejects a contactId in the body', async () => {
      await expect(
        errorsFor(UpdateContactEmploymentHistoryDto, {
          contactId: BODY_CONTACT_ID,
        }),
      ).resolves.toEqual(['contactId']);
    });

    it.each(['schoolName', 'title', 'fromDate', 'canContactEmployer'])(
      'rejects null for the non-nullable %s',
      async (field) => {
        await expect(
          errorsFor(UpdateContactEmploymentHistoryDto, { [field]: null }),
        ).resolves.toEqual([field]);
      },
    );

    it.each(['employerName', 'supervisorName'])(
      'rejects a %s over 100 characters',
      async (field) => {
        await expect(
          errorsFor(UpdateContactEmploymentHistoryDto, {
            [field]: 'a'.repeat(101),
          }),
        ).resolves.toEqual([field]);
      },
    );

    it('accepts null for nullable fields', async () => {
      await expect(
        errorsFor(UpdateContactEmploymentHistoryDto, {
          schoolId: null,
          employerName: null,
          supervisorName: null,
          employerEmail: null,
          supervisorMobile: null,
          toDate: null,
          currentlyWorking: null,
          reasonForLeaving: null,
          description: null,
        }),
      ).resolves.toEqual([]);
    });
  });
});
