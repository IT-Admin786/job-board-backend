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
  CreateCandidateEducationDto,
  UpdateContactEducationDto,
} from '@/auth/contact-educations/dto';
import { ContactEducationEntity } from '@/auth/contact-educations/entity';
import { ContactEducationsService } from '@/auth/contact-educations/service';
import { ContactEntity } from '@/auth/contacts/entity';
import { ContactJwtAuthGuard } from '@/shared/modules/authentication/guard';
import { EducationLevel } from '@/shared/types';
import { ContactEducationsCandidateController } from './contact-educations.candidate.controller';

const EDUCATION_ID = '3f1c2b4a-5d6e-4f70-8a9b-0c1d2e3f4a5b';
const BODY_CONTACT_ID = '7a1d2f9e-3c4b-4e5f-8a6b-1c2d3e4f5a6b';

describe('ContactEducationsCandidateController', () => {
  let controller: ContactEducationsCandidateController;
  let service: ContactEducationsService;

  const contact = { contactId: 'contact-1' } as ContactEntity;
  const data = { contactEducationId: EDUCATION_ID } as ContactEducationEntity;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ContactEducationsCandidateController],
      providers: [
        {
          provide: ContactEducationsService,
          useValue: createMock<ContactEducationsService>(),
        },
      ],
    }).compile();

    controller = module.get(ContactEducationsCandidateController);
    service = module.get(ContactEducationsService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('is protected by the contact auth guard', () => {
    const guards = Reflect.getMetadata(
      GUARDS_METADATA,
      ContactEducationsCandidateController,
    ) as unknown[];

    expect(guards).toContain(ContactJwtAuthGuard);
  });

  it('creates an education for the current contact', async () => {
    const dto = {
      educationLevel: EducationLevel.GRADUATE,
      nameOfSchool: 'State University',
    };
    const spy = jest.spyOn(service, 'createForContact').mockResolvedValue(data);

    await expect(controller.create(contact, dto)).resolves.toEqual({
      success: true,
      message: 'Education created successfully',
      data,
    });
    expect(spy).toHaveBeenCalledWith('contact-1', dto);
  });

  it('updates an education of the current contact', async () => {
    const dto = { degree: null };
    const spy = jest.spyOn(service, 'updateForContact').mockResolvedValue(data);

    await expect(
      controller.update(contact, EDUCATION_ID, dto),
    ).resolves.toEqual({
      success: true,
      message: 'Education updated successfully',
      data,
    });
    expect(spy).toHaveBeenCalledWith('contact-1', EDUCATION_ID, dto);
  });

  it('passes on not found for a missing or another contact’s education', async () => {
    jest
      .spyOn(service, 'updateForContact')
      .mockRejectedValue(new NotFoundException());

    await expect(controller.update(contact, EDUCATION_ID, {})).rejects.toThrow(
      NotFoundException,
    );
  });

  it('binds a UUID pipe to the update route id', async () => {
    const args = Reflect.getMetadata(
      ROUTE_ARGS_METADATA,
      ContactEducationsCandidateController,
      'update',
    ) as Record<string, { data?: string; pipes: PipeTransform[] }>;
    const param = Object.values(args).find((arg) => arg.pipes.length > 0);
    const [pipe] = param?.pipes ?? [];
    const metadata = { type: 'param', data: param?.data } as const;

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
      educationLevel: EducationLevel.GRADUATE,
      nameOfSchool: 'State University',
    };

    it('accepts an education', async () => {
      await expect(
        errorsFor(CreateCandidateEducationDto, body),
      ).resolves.toEqual([]);
    });

    it('rejects a contactId in the body', async () => {
      await expect(
        errorsFor(CreateCandidateEducationDto, {
          ...body,
          contactId: BODY_CONTACT_ID,
        }),
      ).resolves.toEqual(['contactId']);
    });
  });

  describe('update body validation', () => {
    it('accepts an empty body: omitted fields are kept', async () => {
      await expect(errorsFor(UpdateContactEducationDto, {})).resolves.toEqual(
        [],
      );
    });

    it('rejects a contactId in the body', async () => {
      await expect(
        errorsFor(UpdateContactEducationDto, { contactId: BODY_CONTACT_ID }),
      ).resolves.toEqual(['contactId']);
    });

    it.each(['nameOfSchool', 'educationLevel'])(
      'rejects null for the non-nullable %s',
      async (field) => {
        await expect(
          errorsFor(UpdateContactEducationDto, { [field]: null }),
        ).resolves.toEqual([field]);
      },
    );

    it('rejects an empty nameOfSchool', async () => {
      await expect(
        errorsFor(UpdateContactEducationDto, { nameOfSchool: '' }),
      ).resolves.toEqual(['nameOfSchool']);
    });

    it('accepts null for nullable fields', async () => {
      await expect(
        errorsFor(UpdateContactEducationDto, {
          typeOfSchoolId: null,
          degree: null,
          gpa: null,
          address: null,
          state: null,
          graduationDate: null,
          isCurrentlyPersuing: null,
        }),
      ).resolves.toEqual([]);
    });
  });
});
