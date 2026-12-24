import { createMock } from '@golevelup/ts-jest';
import { INestApplication } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { App } from 'supertest/types';

import { ContactCertificationsCandidateController } from '@/auth/contact-certifications/controller';
import { ContactCertificationEntity } from '@/auth/contact-certifications/entity';
import { ContactCertificationsService } from '@/auth/contact-certifications/service';
import { ContactDocumentsPublicController } from '@/auth/contact-documents/controller';
import { ContactEducationsCandidateController } from '@/auth/contact-educations/controller';
import { CandidateProfileCandidateController } from '@/auth/contacts/controller';
import { ContactEntity } from '@/auth/contacts/entity';
import { ContactsService } from '@/auth/contacts/service';
import { env } from '@/env';
import { JobApplicationsCandidateController } from '@/job/job-application/controller';
import { COOKIES } from '@/shared/constants';
import { ContactAuthController } from '@/shared/modules/authentication/controller';
import {
  ContactAuth,
  EmployerAuth,
  StaffAuth,
} from '@/shared/modules/authentication/decorator';
import {
  ContactJwtAuthGuard,
  EmployerJwtAuthGuard,
  StaffJwtAuthGuard,
  TrustedOriginGuard,
} from '@/shared/modules/authentication/guard';
import { ContactJwtStrategy } from '@/shared/modules/authentication/strategy';
import { AuthSubjectEnum } from '@/shared/modules/authentication/type';

const TRUSTED = 'https://app.example.test';
const CONTACT = { contactId: 'contact-1', deactivatedAt: null };

// Real tokens for the real ContactJwtStrategy, which reads the bearer
// header first and the cookie only without one.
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

const guardsOf = (target: object, method?: string) =>
  (Reflect.getMetadata(
    GUARDS_METADATA,
    method === undefined ? target : (target as Record<string, object>)[method],
  ) ?? []) as unknown[];

describe('Contact auth CSRF protection', () => {
  let app: INestApplication<App>;
  const cookie = `${COOKIES.CONTACT_ACCESS_TOKEN_COOKIE}=${VALID_TOKEN}`;
  const certification = { certificationArea: 'Reading' };

  beforeAll(async () => {
    jest.replaceProperty(env, 'ALLOWED_ORIGINS', [
      TRUSTED,
      'http://localhost:3000',
    ]);

    const module = await Test.createTestingModule({
      controllers: [
        ContactCertificationsCandidateController,
        CandidateProfileCandidateController,
      ],
      providers: [
        {
          provide: ContactCertificationsService,
          useValue: createMock<ContactCertificationsService>({
            createForContact: () =>
              Promise.resolve({} as ContactCertificationEntity),
          }),
        },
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
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    jest.restoreAllMocks();
  });

  const post = () =>
    request(app.getHttpServer()).post('/candidate/profile/certifications');

  describe('cookie-authenticated writes', () => {
    it('accepts a trusted Origin', async () => {
      await post()
        .set('Cookie', cookie)
        .set('Origin', TRUSTED)
        .send(certification)
        .expect(201);
    });

    it('compares origins after URL normalization', async () => {
      await post()
        .set('Cookie', cookie)
        .set('Origin', 'HTTPS://APP.EXAMPLE.TEST:443')
        .send(certification)
        .expect(201);
    });

    it.each([
      ['another site', 'https://evil.example.test'],
      ['a subdomain of a trusted origin', 'https://evil.app.example.test'],
      ['a trusted origin as a prefix', 'https://app.example.test.evil.test'],
      ['another scheme', 'http://app.example.test'],
      ['another port', 'https://app.example.test:8443'],
      ['the opaque null origin', 'null'],
      ['a malformed origin', 'not a url'],
    ])('rejects %s with 403', async (_, origin) => {
      await post()
        .set('Cookie', cookie)
        .set('Origin', origin)
        .send(certification)
        .expect(403);
    });

    it('accepts a trusted Referer when Origin is missing', async () => {
      await post()
        .set('Cookie', cookie)
        .set('Referer', `${TRUSTED}/profile/certifications?tab=1`)
        .send(certification)
        .expect(201);
    });

    it.each([
      ['an untrusted', 'https://evil.example.test/page'],
      ['a malformed', '::::'],
    ])('rejects %s Referer with 403', async (_, referer) => {
      await post()
        .set('Cookie', cookie)
        .set('Referer', referer)
        .send(certification)
        .expect(403);
    });

    it('rejects a request with neither Origin nor Referer', async () => {
      await post().set('Cookie', cookie).send(certification).expect(403);
    });

    it('does not take Host or X-Forwarded-Host as the origin', async () => {
      await post()
        .set('Cookie', cookie)
        .set('Host', 'app.example.test')
        .set('X-Forwarded-Host', 'app.example.test')
        .send(certification)
        .expect(403);
    });

    // What a browser sends for an auto-submitted <form method="post"> on
    // another site: the SameSite=None cookie, its own Origin, a form body.
    it('rejects a cross-site form-encoded POST', async () => {
      await post()
        .set('Cookie', cookie)
        .set('Origin', 'https://evil.example.test')
        .set('Referer', 'https://evil.example.test/attack.html')
        .type('form')
        .send('certificationArea=Reading')
        .expect(403);
    });

    it('rejects an untrusted Origin on PUT as well', async () => {
      await request(app.getHttpServer())
        .put('/candidate/profile')
        .set('Cookie', cookie)
        .set('Origin', 'https://evil.example.test')
        .send({})
        .expect(403);
    });

    it('does not check GET requests', async () => {
      await request(app.getHttpServer())
        .get('/candidate/profile')
        .set('Cookie', cookie)
        .set('Origin', 'https://evil.example.test')
        .expect(200);
    });
  });

  describe('bearer-authenticated writes', () => {
    it('accepts a valid bearer token without Origin', async () => {
      await post()
        .set('Authorization', `Bearer ${VALID_TOKEN}`)
        .send(certification)
        .expect(201);
    });

    it.each([
      ['a forged', FORGED_TOKEN],
      ['a staff', STAFF_TOKEN],
      ['a garbage', 'wrong'],
    ])(
      'keeps the 401 for %s bearer token, even with a cookie',
      async (_, token) => {
        await post()
          .set('Authorization', `Bearer ${token}`)
          .set('Cookie', cookie)
          .set('Origin', TRUSTED)
          .send(certification)
          .expect(401);
      },
    );

    it('still checks the origin for a non-bearer Authorization header', async () => {
      await post()
        .set('Authorization', 'Basic dXNlcjpwYXNz')
        .set('Cookie', cookie)
        .send(certification)
        .expect(403);
    });

    it('still requires authentication', async () => {
      await post().set('Origin', TRUSTED).send(certification).expect(401);
    });
  });

  describe('route coverage', () => {
    it('ContactAuth() runs the JWT guard, then the origin check', () => {
      @ContactAuth()
      class Target {}

      expect(guardsOf(Target)).toEqual([
        ContactJwtAuthGuard,
        TrustedOriginGuard,
      ]);
    });

    it.each([
      ContactCertificationsCandidateController,
      ContactEducationsCandidateController,
      CandidateProfileCandidateController,
      ContactDocumentsPublicController,
      JobApplicationsCandidateController,
    ])('%p is protected', (controller) => {
      expect(guardsOf(controller)).toContain(TrustedOriginGuard);
    });

    it('protects the contact auth route that uses ContactAuth()', () => {
      expect(
        guardsOf(ContactAuthController.prototype, 'resendVerificationEmail'),
      ).toContain(TrustedOriginGuard);
    });

    it.each(['login', 'refresh', 'logout', 'signup'])(
      'leaves %s without the origin check',
      (method) => {
        expect(guardsOf(ContactAuthController.prototype, method)).not.toContain(
          TrustedOriginGuard,
        );
      },
    );

    it('adds the origin check to staff and employer auth', () => {
      @StaffAuth()
      class StaffTarget {}
      @EmployerAuth()
      class EmployerTarget {}

      expect(guardsOf(StaffTarget)).toEqual([
        StaffJwtAuthGuard,
        TrustedOriginGuard,
      ]);
      expect(guardsOf(EmployerTarget)).toEqual([
        EmployerJwtAuthGuard,
        TrustedOriginGuard,
      ]);
    });
  });
});
