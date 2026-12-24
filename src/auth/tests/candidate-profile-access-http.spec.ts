import { createMock, DeepMocked } from '@golevelup/ts-jest';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { App } from 'supertest/types';

import { CandidateProfileCandidateController } from '@/auth/contacts/controller';
import { ContactEntity } from '@/auth/contacts/entity';
import { ContactsService } from '@/auth/contacts/service';
import { env } from '@/env';
import { COOKIES } from '@/shared/constants';
import { ContactJwtStrategy } from '@/shared/modules/authentication/strategy';
import { AuthSubjectEnum } from '@/shared/modules/authentication/type';

const CANDIDATE_ID = '0b5b0c1e-6a4d-4c5e-9d57-2f1f0f6f3a01';
const EMPLOYER_ID = '0b5b0c1e-6a4d-4c5e-9d57-2f1f0f6f3a02';
const DEACTIVATED_ID = '0b5b0c1e-6a4d-4c5e-9d57-2f1f0f6f3a03';

// Contacts the strategy can load, by id.
const CONTACTS: Record<string, Partial<ContactEntity>> = {
  [CANDIDATE_ID]: { contactId: CANDIDATE_ID, deactivatedAt: null },
  [EMPLOYER_ID]: { contactId: EMPLOYER_ID, deactivatedAt: null },
  [DEACTIVATED_ID]: { contactId: DEACTIVATED_ID, deactivatedAt: new Date() },
};

const jwt = new JwtService({ secret: env.JWT_ACCESS_SECRET });
const token = (sub: string, type: AuthSubjectEnum) => jwt.sign({ sub, type });

// GET and PUT /candidate/profile over HTTP with the real contact JWT strategy:
// who may use it, and that the profile is always the caller's own.
describe('Candidate profile access (HTTP)', () => {
  let app: INestApplication<App>;
  let contactsService: DeepMocked<ContactsService>;

  beforeAll(async () => {
    contactsService = createMock<ContactsService>();

    const module = await Test.createTestingModule({
      controllers: [CandidateProfileCandidateController],
      providers: [
        { provide: ContactsService, useValue: contactsService },
        ContactJwtStrategy,
      ],
    }).compile();

    app = module.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    contactsService.findOneByIdForAuth.mockImplementation((contactId) =>
      Promise.resolve((CONTACTS[contactId] ?? null) as ContactEntity | null),
    );
    contactsService.findCandidateProfile.mockImplementation((contactId) =>
      Promise.resolve({ contactId } as never),
    );
  });

  const get = (path = '/candidate/profile') =>
    request(app.getHttpServer()).get(path);

  describe('allowed', () => {
    it.each([
      ['a candidate bearer token', CANDIDATE_ID, AuthSubjectEnum.CONTACT],
      ['an employer bearer token', EMPLOYER_ID, AuthSubjectEnum.EMPLOYER],
    ])('returns the caller’s own profile for %s', async (_, id, type) => {
      const response = await get()
        .set('Authorization', `Bearer ${token(id, type)}`)
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        data: { contactId: id },
      });
      expect(contactsService.findCandidateProfile).toHaveBeenCalledWith(id);
    });

    it.each([
      [
        'the candidate cookie',
        COOKIES.CONTACT_ACCESS_TOKEN_COOKIE,
        CANDIDATE_ID,
        AuthSubjectEnum.CONTACT,
      ],
      [
        'the employer cookie',
        COOKIES.EMPLOYER_ACCESS_TOKEN_COOKIE,
        EMPLOYER_ID,
        AuthSubjectEnum.EMPLOYER,
      ],
    ])('accepts %s', async (_, cookie, id, type) => {
      await get()
        .set('Cookie', `${cookie}=${token(id, type)}`)
        .expect(200);
      expect(contactsService.findCandidateProfile).toHaveBeenCalledWith(id);
    });
  });

  describe('update', () => {
    it.each([
      // Existing candidate clients don't send contactId.
      [
        'a candidate',
        CANDIDATE_ID,
        AuthSubjectEnum.CONTACT,
        { firstName: 'Jo' },
        false,
      ],
      [
        'an employer',
        EMPLOYER_ID,
        AuthSubjectEnum.EMPLOYER,
        { firstName: 'Jo', contactId: EMPLOYER_ID },
        true,
      ],
      // The service refuses it when the contact is an employer by now.
      [
        'a candidate session with contactId',
        EMPLOYER_ID,
        AuthSubjectEnum.CONTACT,
        { firstName: 'Jo', contactId: EMPLOYER_ID },
        false,
      ],
    ])('passes on the update of %s', async (_, id, type, body, isEmployer) => {
      contactsService.updateCandidateProfile.mockResolvedValue({
        contactId: id,
      } as never);

      const response = await request(app.getHttpServer())
        .put('/candidate/profile')
        .set('Authorization', `Bearer ${token(id, type)}`)
        .field(body)
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        data: { contactId: id },
      });
      expect(contactsService.updateCandidateProfile).toHaveBeenCalledWith(
        id,
        body,
        undefined,
        isEmployer,
      );
    });
  });

  describe('own profile only', () => {
    it('ignores a contact id sent in the query', async () => {
      await get(`/candidate/profile?contactId=${CANDIDATE_ID}`)
        .set(
          'Authorization',
          `Bearer ${token(EMPLOYER_ID, AuthSubjectEnum.EMPLOYER)}`,
        )
        .expect(200);

      expect(contactsService.findCandidateProfile).toHaveBeenCalledWith(
        EMPLOYER_ID,
      );
    });

    it('has no route for another contact’s profile', async () => {
      await get(`/candidate/profile/${CANDIDATE_ID}`)
        .set(
          'Authorization',
          `Bearer ${token(EMPLOYER_ID, AuthSubjectEnum.EMPLOYER)}`,
        )
        .expect(404);
      expect(contactsService.findCandidateProfile).not.toHaveBeenCalled();
    });
  });

  describe('refused with 401', () => {
    it.each([
      ['no token', undefined],
      ['a staff token', token(CANDIDATE_ID, AuthSubjectEnum.STAFF)],
      [
        'a token signed with another secret',
        new JwtService({ secret: 'not-the-secret' }).sign({
          sub: CANDIDATE_ID,
          type: AuthSubjectEnum.CONTACT,
        }),
      ],
      [
        'an expired token',
        jwt.sign(
          { sub: CANDIDATE_ID, type: AuthSubjectEnum.CONTACT },
          { expiresIn: -10 },
        ),
      ],
      ['a deactivated contact', token(DEACTIVATED_ID, AuthSubjectEnum.CONTACT)],
      ['an unknown contact', token('missing', AuthSubjectEnum.CONTACT)],
    ])('%s', async (_, bearer) => {
      const req = get();
      if (bearer !== undefined) {
        req.set('Authorization', `Bearer ${bearer}`);
      }

      await req.expect(401);
      expect(contactsService.findCandidateProfile).not.toHaveBeenCalled();
    });
  });
});
