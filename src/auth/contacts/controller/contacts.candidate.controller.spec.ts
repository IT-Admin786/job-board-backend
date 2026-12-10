import { createMock } from '@golevelup/ts-jest';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Test, TestingModule } from '@nestjs/testing';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UpdateCandidateProfileDto } from '@/auth/contacts/dto';
import { ContactEntity } from '@/auth/contacts/entity';
import { ContactsService } from '@/auth/contacts/service';
import { ContactJwtAuthGuard } from '@/shared/modules/authentication/guard';
import { ContactsCandidateController } from './contacts.candidate.controller';

describe('ContactsCandidateController', () => {
  let controller: ContactsCandidateController;
  let service: ContactsService;

  const candidate = { contactId: 'contact-1' } as ContactEntity;
  const profile = {
    contactId: 'contact-1',
    firstName: 'John',
    educations: [],
    employmentHistories: [],
  } as unknown as ContactEntity;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ContactsCandidateController],
      providers: [
        { provide: ContactsService, useValue: createMock<ContactsService>() },
      ],
    }).compile();

    controller = module.get<ContactsCandidateController>(
      ContactsCandidateController,
    );
    service = module.get<ContactsService>(ContactsService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('is protected by the contact auth guard', () => {
    const guards = Reflect.getMetadata(
      GUARDS_METADATA,
      ContactsCandidateController,
    ) as unknown[];

    expect(guards).toContain(ContactJwtAuthGuard);
  });

  describe('findProfile', () => {
    it("returns the logged-in candidate's profile", async () => {
      const spy = jest
        .spyOn(service, 'findCandidateProfile')
        .mockResolvedValue(profile);

      await expect(controller.findProfile(candidate)).resolves.toEqual({
        success: true,
        message: 'Candidate profile fetched successfully',
        data: profile,
      });
      expect(spy).toHaveBeenCalledWith('contact-1');
    });

    it('passes on a missing candidate', async () => {
      jest
        .spyOn(service, 'findCandidateProfile')
        .mockRejectedValue(new NotFoundException('Contact not found'));

      await expect(controller.findProfile(candidate)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('updateProfile', () => {
    it("updates the logged-in candidate's profile", async () => {
      const dto = { firstName: 'Jane' };
      const spy = jest
        .spyOn(service, 'updateCandidateProfile')
        .mockResolvedValue(profile);

      await expect(controller.updateProfile(candidate, dto)).resolves.toEqual({
        success: true,
        message: 'Candidate profile updated successfully',
        data: profile,
      });
      expect(spy).toHaveBeenCalledWith('contact-1', dto);
    });

    it('only ever updates the contact from the access token', async () => {
      // A contactId sent in the body is not part of the DTO and is ignored.
      const dto = {
        firstName: 'Jane',
        contactId: 'contact-2',
      } as UpdateCandidateProfileDto;
      const spy = jest
        .spyOn(service, 'updateCandidateProfile')
        .mockResolvedValue(profile);

      await controller.updateProfile(candidate, dto);

      expect(spy).toHaveBeenCalledWith('contact-1', expect.anything());
    });

    it('passes on a contact that is not a candidate', async () => {
      jest
        .spyOn(service, 'updateCandidateProfile')
        .mockRejectedValue(new ForbiddenException());

      await expect(controller.updateProfile(candidate, {})).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('UpdateCandidateProfileDto', () => {
    const errorsFor = (body: object) =>
      validate(plainToInstance(UpdateCandidateProfileDto, body), {
        whitelist: true,
      });

    it('accepts an empty body: every field is optional', async () => {
      await expect(errorsFor({})).resolves.toHaveLength(0);
    });

    it('accepts null to clear an optional field', async () => {
      await expect(
        errorsFor({ lastName: null, bio: null, websiteUrl: null }),
      ).resolves.toHaveLength(0);
    });

    it('accepts null to clear every nullable column', async () => {
      await expect(
        errorsFor({
          lastName: null,
          gender: null,
          dob: null,
          bio: null,
          linkedinUrl: null,
          websiteUrl: null,
          creditsBeyondDegree: null,
        }),
      ).resolves.toHaveLength(0);
    });

    it('accepts a body without firstName or creditsBeyondDegree', async () => {
      await expect(errorsFor({ lastName: 'Doe' })).resolves.toHaveLength(0);
    });

    it('accepts a valid profile', async () => {
      await expect(
        errorsFor({
          firstName: 'Jane',
          lastName: 'Doe',
          mobile: '5551234567',
          dob: '1990-01-01',
          linkedinUrl: 'https://linkedin.com/in/janedoe',
          websiteUrl: 'https://janedoe.com',
          creditsBeyondDegree: 12,
        }),
      ).resolves.toHaveLength(0);
    });

    it.each([
      ['firstName', { firstName: 'J' }],
      ['dob', { dob: 'not-a-date' }],
      ['linkedinUrl', { linkedinUrl: 'not a url' }],
      ['websiteUrl', { websiteUrl: 'not a url' }],
      ['creditsBeyondDegree', { creditsBeyondDegree: -1 }],
      ['gender', { gender: 'UNKNOWN' }],
    ])('rejects an invalid %s', async (property, body) => {
      const errors = await errorsFor(body);

      expect(errors.map((error) => error.property)).toContain(property);
    });

    it.each([
      [
        'firstName: null, as the column is not nullable',
        'firstName',
        { firstName: null },
      ],
      [
        'creditsBeyondDegree: 1.5, as it must be an integer',
        'creditsBeyondDegree',
        { creditsBeyondDegree: 1.5 },
      ],
      [
        'creditsBeyondDegree: 2147483648, above the PostgreSQL integer maximum',
        'creditsBeyondDegree',
        { creditsBeyondDegree: 2147483648 },
      ],
    ])('rejects %s', async (_, property, body) => {
      const errors = await errorsFor(body);

      expect(errors.map((error) => error.property)).toContain(property);
    });
  });
});
