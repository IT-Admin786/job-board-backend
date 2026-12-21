import { createMock, DeepMocked } from '@golevelup/ts-jest';
import {
  ConflictException,
  INestApplication,
  NotFoundException,
  ValidationPipe,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { App } from 'supertest/types';

import { ContactEmploymentHistoriesCandidateController } from '@/auth/contact-employment-histories/controller';
import { ContactEmploymentHistoryEntity } from '@/auth/contact-employment-histories/entity';
import { ContactEmploymentHistoriesService } from '@/auth/contact-employment-histories/service';
import { ContactEntity } from '@/auth/contacts/entity';
import { ContactsService } from '@/auth/contacts/service';
import { env } from '@/env';
import { ContactJwtStrategy } from '@/shared/modules/authentication/strategy';
import { AuthSubjectEnum } from '@/shared/modules/authentication/type';

const CONTACT = { contactId: 'contact-1', deactivatedAt: null };
const EXPERIENCE_ID = '3f1c2b4a-5d6e-4f70-8a9b-0c1d2e3f4a5b';
const OTHER_CONTACT_ID = '7a1d2f9e-3c4b-4e5f-8a6b-1c2d3e4f5a6b';

const jwt = new JwtService({ secret: env.JWT_ACCESS_SECRET });
const VALID_TOKEN = jwt.sign({
  sub: CONTACT.contactId,
  type: AuthSubjectEnum.CONTACT,
});
const STAFF_TOKEN = jwt.sign({
  sub: CONTACT.contactId,
  type: AuthSubjectEnum.STAFF,
});
const FORGED_TOKEN = new JwtService({ secret: 'not-the-secret' }).sign({
  sub: CONTACT.contactId,
  type: AuthSubjectEnum.CONTACT,
});

// The candidate experience routes over HTTP, with the real contact JWT
// strategy and the global ValidationPipe options from main.ts.
describe('Candidate experience API (HTTP)', () => {
  let app: INestApplication<App>;
  let service: DeepMocked<ContactEmploymentHistoriesService>;

  const experience = {
    schoolName: 'Campbell Elementary School',
    title: 'Science Teacher',
    fromDate: '2020-01-01',
  };
  const saved = {
    contactEmploymentHistoryId: EXPERIENCE_ID,
    contactId: CONTACT.contactId,
    ...experience,
  } as unknown as ContactEmploymentHistoryEntity;

  beforeAll(async () => {
    service = createMock<ContactEmploymentHistoriesService>();

    const module = await Test.createTestingModule({
      controllers: [ContactEmploymentHistoriesCandidateController],
      providers: [
        { provide: ContactEmploymentHistoriesService, useValue: service },
        {
          provide: ContactsService,
          useValue: createMock<ContactsService>({
            findOneByIdForAuth: () =>
              Promise.resolve(CONTACT as unknown as ContactEntity),
          }),
        },
        ContactJwtStrategy,
      ],
    }).compile();

    app = module.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    service.createForContact.mockResolvedValue(saved);
    service.updateForContact.mockResolvedValue(saved);
  });

  const post = (token: string = VALID_TOKEN) =>
    request(app.getHttpServer())
      .post('/candidate/profile/experience')
      .set('Authorization', `Bearer ${token}`);

  const put = (id: string = EXPERIENCE_ID, token: string = VALID_TOKEN) =>
    request(app.getHttpServer())
      .put(`/candidate/profile/experience/${id}`)
      .set('Authorization', `Bearer ${token}`);

  describe('authentication', () => {
    it('rejects a request without a token with 401', async () => {
      await request(app.getHttpServer())
        .post('/candidate/profile/experience')
        .send(experience)
        .expect(401);
      expect(service.createForContact).not.toHaveBeenCalled();
    });

    it.each([
      ['a forged token', FORGED_TOKEN],
      ['a staff token', STAFF_TOKEN],
    ])('rejects %s with 401', async (_, token) => {
      await put(EXPERIENCE_ID, token).send({ title: 'Principal' }).expect(401);
      expect(service.updateForContact).not.toHaveBeenCalled();
    });
  });

  describe('POST /candidate/profile/experience', () => {
    it('creates the experience for the session contact', async () => {
      const response = await post().send(experience).expect(201);

      expect(response.body).toMatchObject({
        success: true,
        message: 'Experience created successfully',
        data: { contactEmploymentHistoryId: EXPERIENCE_ID },
      });
      expect(service.createForContact).toHaveBeenCalledWith(
        CONTACT.contactId,
        expect.objectContaining(experience),
      );
    });

    it('rejects a contactId in the body with 400', async () => {
      await post()
        .send({ ...experience, contactId: OTHER_CONTACT_ID })
        .expect(400);
      expect(service.createForContact).not.toHaveBeenCalled();
    });

    it.each(['title', 'fromDate'])(
      'rejects a missing %s with 400',
      async (field) => {
        const body: Record<string, unknown> = { ...experience };
        delete body[field];

        await post().send(body).expect(400);
        expect(service.createForContact).not.toHaveBeenCalled();
      },
    );

    it.each([
      ['an invalid fromDate', { fromDate: 'yesterday' }],
      ['an invalid schoolId', { schoolId: 'not-a-uuid' }],
      ['an invalid employerEmail', { employerEmail: 'not-an-email' }],
      [
        'an employerName over 100 characters',
        { employerName: 'a'.repeat(101) },
      ],
      ['a non-boolean currentlyWorking', { currentlyWorking: 'maybe' }],
    ])('rejects %s with 400', async (_, override) => {
      await post()
        .send({ ...experience, ...override })
        .expect(400);
      expect(service.createForContact).not.toHaveBeenCalled();
    });
  });

  describe('PUT /candidate/profile/experience/:experienceId', () => {
    it('updates the session contact’s experience', async () => {
      const response = await put().send({ description: null }).expect(200);

      expect(response.body).toMatchObject({
        success: true,
        message: 'Experience updated successfully',
        data: { contactEmploymentHistoryId: EXPERIENCE_ID },
      });
      expect(service.updateForContact).toHaveBeenCalledWith(
        CONTACT.contactId,
        EXPERIENCE_ID,
        { description: null },
      );
    });

    it('passes lastUpdatedAt on for the version check', async () => {
      const lastUpdatedAt = '2025-02-02T10:00:00.123Z';

      await put().send({ title: 'Principal', lastUpdatedAt }).expect(200);
      expect(service.updateForContact).toHaveBeenCalledWith(
        CONTACT.contactId,
        EXPERIENCE_ID,
        { title: 'Principal', lastUpdatedAt },
      );
    });

    it('rejects an invalid experience id with 400', async () => {
      await put('not-a-uuid').send({}).expect(400);
      expect(service.updateForContact).not.toHaveBeenCalled();
    });

    it.each([
      ['a contactId', { contactId: OTHER_CONTACT_ID }],
      ['a null title', { title: null }],
      ['a null fromDate', { fromDate: null }],
      ['a null schoolName', { schoolName: null }],
      ['a null canContactEmployer', { canContactEmployer: null }],
      ['an invalid lastUpdatedAt', { lastUpdatedAt: 'yesterday' }],
      ['a null lastUpdatedAt', { lastUpdatedAt: null }],
    ])('rejects %s with 400', async (_, body) => {
      await put().send(body).expect(400);
      expect(service.updateForContact).not.toHaveBeenCalled();
    });

    it('accepts null for nullable fields', async () => {
      await put()
        .send({ toDate: null, currentlyWorking: null, employerName: null })
        .expect(200);
    });

    it('answers 404 for another candidate’s experience', async () => {
      service.updateForContact.mockRejectedValue(
        new NotFoundException('Experience not found for this candidate'),
      );

      await put().send({ title: 'Principal' }).expect(404);
    });

    it('answers 409 for a stale update', async () => {
      service.updateForContact.mockRejectedValue(new ConflictException());

      await put()
        .send({ title: 'Principal', lastUpdatedAt: '2025-01-01T00:00:00Z' })
        .expect(409);
    });
  });
});
