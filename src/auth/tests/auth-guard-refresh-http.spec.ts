import { createMock, DeepMocked } from '@golevelup/ts-jest';
import {
  Controller,
  Get,
  HttpCode,
  INestApplication,
  InternalServerErrorException,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { App } from 'supertest/types';

import { ContactEntity } from '@/auth/contacts/entity';
import { ContactsService } from '@/auth/contacts/service';
import { StaffEntity } from '@/auth/staffs/entity';
import { StaffsService } from '@/auth/staffs/service';
import { env } from '@/env';
import { COOKIES } from '@/shared/constants';
import {
  ContactAuth,
  CurrentContact,
  CurrentStaff,
  EmployerAuth,
  StaffAuth,
} from '@/shared/modules/authentication/decorator';
import { AuthService } from '@/shared/modules/authentication/service';
import {
  ContactJwtStrategy,
  EmployerJwtStrategy,
  StaffJwtStrategy,
} from '@/shared/modules/authentication/strategy';
import { AuthSubjectEnum } from '@/shared/modules/authentication/type';

const TRUSTED = 'https://app.example.test';
const UNTRUSTED = 'https://evil.example.test';

const STAFF_ID = 'staff-1';
const CANDIDATE_ID = 'candidate-1';
const EMPLOYER_ID = 'employer-1';

const jwt = new JwtService({ secret: env.JWT_ACCESS_SECRET });
const accessToken = (sub: string, type: AuthSubjectEnum) =>
  jwt.sign({ sub, type });
const expiredAccessToken = (sub: string, type: AuthSubjectEnum) =>
  jwt.sign({ sub, type, exp: Math.floor(Date.now() / 1000) - 60 });

@Controller('test/staff')
class StaffTestController {
  @Get()
  @StaffAuth()
  get(@CurrentStaff() staff: StaffEntity) {
    return { id: staff.staffId };
  }

  @Post()
  @HttpCode(200)
  @StaffAuth()
  post(@CurrentStaff() staff: StaffEntity) {
    return { id: staff.staffId };
  }
}

@Controller('test/contact')
class ContactTestController {
  @Get()
  @ContactAuth()
  get(@CurrentContact() contact: ContactEntity) {
    return { id: contact.contactId };
  }
}

@Controller('test/employer')
class EmployerTestController {
  @Get()
  @EmployerAuth()
  get(@CurrentContact() contact: ContactEntity) {
    return { id: contact.contactId };
  }

  @Post()
  @HttpCode(200)
  @EmployerAuth()
  post(@CurrentContact() contact: ContactEntity) {
    return { id: contact.contactId };
  }
}

// The JWT auth guards replace an expired access token from the subject's
// refresh-token cookie, over HTTP with the real strategies.
describe('Auth guard access token refresh (HTTP)', () => {
  let app: INestApplication<App>;
  let authService: DeepMocked<AuthService>;
  let contactsService: DeepMocked<ContactsService>;
  let staffsService: DeepMocked<StaffsService>;

  beforeAll(async () => {
    jest.replaceProperty(env, 'ALLOWED_ORIGINS', [TRUSTED]);

    authService = createMock<AuthService>();
    contactsService = createMock<ContactsService>();
    staffsService = createMock<StaffsService>();

    const module = await Test.createTestingModule({
      controllers: [
        StaffTestController,
        ContactTestController,
        EmployerTestController,
      ],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: ContactsService, useValue: contactsService },
        { provide: StaffsService, useValue: staffsService },
        StaffJwtStrategy,
        ContactJwtStrategy,
        EmployerJwtStrategy,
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

  beforeEach(() => {
    jest.clearAllMocks();
    staffsService.findOneByIdForAuth.mockImplementation((staffId) =>
      Promise.resolve(
        staffId === STAFF_ID
          ? ({ staffId, deactivatedAt: null } as StaffEntity)
          : null,
      ),
    );
    contactsService.findOneByIdForAuth.mockImplementation((contactId) =>
      Promise.resolve({ contactId, deactivatedAt: null } as ContactEntity),
    );
    contactsService.isEmployer.mockReturnValue(true);
  });

  const get = (path: string) => request(app.getHttpServer()).get(path);
  const post = (path: string) => request(app.getHttpServer()).post(path);

  const setCookies = (response: request.Response) =>
    (response.headers['set-cookie'] as unknown as string[] | undefined) ?? [];

  // The last Set-Cookie for a name wins; earlier ones expire leftovers.
  const cookieValue = (response: request.Response, name: COOKIES) =>
    setCookies(response)
      .findLast((cookie) => cookie.startsWith(`${name}=`))
      ?.split(';')[0]
      .slice(name.length + 1);

  describe('staff routes', () => {
    it('refreshes an expired access cookie and lets the request through', async () => {
      const newToken = accessToken(STAFF_ID, AuthSubjectEnum.STAFF);
      authService.refreshAccessToken.mockResolvedValue({
        accessToken: newToken,
      });

      const response = await get('/test/staff')
        .set('Cookie', [
          `${COOKIES.STAFF_ACCESS_TOKEN_COOKIE}=${expiredAccessToken(STAFF_ID, AuthSubjectEnum.STAFF)}`,
          `${COOKIES.STAFF_REFRESH_TOKEN_COOKIE}=staff-refresh`,
        ])
        .expect(200);

      expect(response.body).toEqual({ id: STAFF_ID });
      expect(authService.refreshAccessToken).toHaveBeenCalledWith(
        AuthSubjectEnum.STAFF,
        'staff-refresh',
      );
      expect(cookieValue(response, COOKIES.STAFF_ACCESS_TOKEN_COOKIE)).toBe(
        newToken,
      );
    });

    it('refreshes when the browser already dropped the access cookie', async () => {
      authService.refreshAccessToken.mockResolvedValue({
        accessToken: accessToken(STAFF_ID, AuthSubjectEnum.STAFF),
      });

      const response = await get('/test/staff')
        .set('Cookie', `${COOKIES.STAFF_REFRESH_TOKEN_COOKIE}=staff-refresh`)
        .expect(200);

      expect(response.body).toEqual({ id: STAFF_ID });
    });

    it('does not refresh a valid access cookie', async () => {
      await get('/test/staff')
        .set('Cookie', [
          `${COOKIES.STAFF_ACCESS_TOKEN_COOKIE}=${accessToken(STAFF_ID, AuthSubjectEnum.STAFF)}`,
          `${COOKIES.STAFF_REFRESH_TOKEN_COOKIE}=staff-refresh`,
        ])
        .expect(200);

      expect(authService.refreshAccessToken).not.toHaveBeenCalled();
    });

    it('returns 401 without a refresh cookie', async () => {
      await get('/test/staff')
        .set(
          'Cookie',
          `${COOKIES.STAFF_ACCESS_TOKEN_COOKIE}=${expiredAccessToken(STAFF_ID, AuthSubjectEnum.STAFF)}`,
        )
        .expect(401);

      expect(authService.refreshAccessToken).not.toHaveBeenCalled();
    });

    it('returns 401 and clears the staff cookies when the refresh token is rejected', async () => {
      authService.refreshAccessToken.mockRejectedValue(
        new UnauthorizedException('Invalid or expired refresh token'),
      );

      const response = await get('/test/staff')
        .set('Cookie', `${COOKIES.STAFF_REFRESH_TOKEN_COOKIE}=staff-refresh`)
        .expect(401);

      expect(cookieValue(response, COOKIES.STAFF_ACCESS_TOKEN_COOKIE)).toBe('');
      expect(cookieValue(response, COOKIES.STAFF_REFRESH_TOKEN_COOKIE)).toBe(
        '',
      );
    });

    it('does not refresh a bearer-authenticated request', async () => {
      await get('/test/staff')
        .set(
          'Authorization',
          `Bearer ${expiredAccessToken(STAFF_ID, AuthSubjectEnum.STAFF)}`,
        )
        .set('Cookie', `${COOKIES.STAFF_REFRESH_TOKEN_COOKIE}=staff-refresh`)
        .expect(401);

      expect(authService.refreshAccessToken).not.toHaveBeenCalled();
    });

    it('does not use another subject’s refresh cookie', async () => {
      await get('/test/staff')
        .set(
          'Cookie',
          `${COOKIES.CONTACT_REFRESH_TOKEN_COOKIE}=contact-refresh`,
        )
        .expect(401);

      expect(authService.refreshAccessToken).not.toHaveBeenCalled();
    });

    it('passes on a refresh failure that is not a 401', async () => {
      authService.refreshAccessToken.mockRejectedValue(
        new InternalServerErrorException(),
      );

      await get('/test/staff')
        .set('Cookie', `${COOKIES.STAFF_REFRESH_TOKEN_COOKIE}=staff-refresh`)
        .expect(500);
    });
  });

  describe('candidate routes', () => {
    it('refreshes from the contact refresh cookie', async () => {
      authService.refreshAccessToken.mockResolvedValue({
        accessToken: accessToken(CANDIDATE_ID, AuthSubjectEnum.CONTACT),
      });

      const response = await get('/test/contact')
        .set('Cookie', [
          `${COOKIES.CONTACT_ACCESS_TOKEN_COOKIE}=${expiredAccessToken(CANDIDATE_ID, AuthSubjectEnum.CONTACT)}`,
          `${COOKIES.CONTACT_REFRESH_TOKEN_COOKIE}=contact-refresh`,
        ])
        .expect(200);

      expect(response.body).toEqual({ id: CANDIDATE_ID });
      expect(authService.refreshAccessToken).toHaveBeenCalledTimes(1);
      expect(authService.refreshAccessToken).toHaveBeenCalledWith(
        AuthSubjectEnum.CONTACT,
        'contact-refresh',
      );
    });

    // A browser can hold a candidate login and an employer login for two
    // different accounts. A candidate request must never continue as the
    // employer account.
    it('does not switch to the employer session when the candidate access token has expired', async () => {
      await get('/test/contact')
        .set('Cookie', [
          `${COOKIES.CONTACT_ACCESS_TOKEN_COOKIE}=${expiredAccessToken(CANDIDATE_ID, AuthSubjectEnum.CONTACT)}`,
          `${COOKIES.EMPLOYER_REFRESH_TOKEN_COOKIE}=employer-refresh`,
        ])
        .expect(401);

      expect(authService.refreshAccessToken).not.toHaveBeenCalled();
    });

    it('does not switch to the employer session when the candidate refresh is rejected', async () => {
      authService.refreshAccessToken.mockRejectedValue(
        new UnauthorizedException(),
      );

      const response = await get('/test/contact')
        .set('Cookie', [
          `${COOKIES.CONTACT_REFRESH_TOKEN_COOKIE}=contact-refresh`,
          `${COOKIES.EMPLOYER_REFRESH_TOKEN_COOKIE}=employer-refresh`,
        ])
        .expect(401);

      expect(authService.refreshAccessToken).toHaveBeenCalledTimes(1);
      expect(authService.refreshAccessToken).toHaveBeenCalledWith(
        AuthSubjectEnum.CONTACT,
        'contact-refresh',
      );
      expect(cookieValue(response, COOKIES.CONTACT_REFRESH_TOKEN_COOKIE)).toBe(
        '',
      );
      expect(
        cookieValue(response, COOKIES.EMPLOYER_REFRESH_TOKEN_COOKIE),
      ).toBeUndefined();
    });

    it('refreshes the candidate session when both sessions have a refresh cookie', async () => {
      authService.refreshAccessToken.mockResolvedValue({
        accessToken: accessToken(CANDIDATE_ID, AuthSubjectEnum.CONTACT),
      });

      const response = await get('/test/contact')
        .set('Cookie', [
          `${COOKIES.CONTACT_REFRESH_TOKEN_COOKIE}=contact-refresh`,
          `${COOKIES.EMPLOYER_REFRESH_TOKEN_COOKIE}=employer-refresh`,
        ])
        .expect(200);

      expect(response.body).toEqual({ id: CANDIDATE_ID });
      expect(authService.refreshAccessToken).toHaveBeenCalledTimes(1);
      expect(authService.refreshAccessToken).toHaveBeenCalledWith(
        AuthSubjectEnum.CONTACT,
        'contact-refresh',
      );
    });

    it('refreshes the employer session when the browser has no candidate cookies', async () => {
      authService.refreshAccessToken.mockResolvedValue({
        accessToken: accessToken(EMPLOYER_ID, AuthSubjectEnum.EMPLOYER),
      });

      const response = await get('/test/contact')
        .set(
          'Cookie',
          `${COOKIES.EMPLOYER_REFRESH_TOKEN_COOKIE}=employer-refresh`,
        )
        .expect(200);

      expect(response.body).toEqual({ id: EMPLOYER_ID });
      expect(authService.refreshAccessToken).toHaveBeenCalledWith(
        AuthSubjectEnum.EMPLOYER,
        'employer-refresh',
      );
    });
  });

  describe('employer routes', () => {
    it('refreshes from the employer refresh cookie', async () => {
      authService.refreshAccessToken.mockResolvedValue({
        accessToken: accessToken(EMPLOYER_ID, AuthSubjectEnum.EMPLOYER),
      });

      const response = await get('/test/employer')
        .set(
          'Cookie',
          `${COOKIES.EMPLOYER_REFRESH_TOKEN_COOKIE}=employer-refresh`,
        )
        .expect(200);

      expect(response.body).toEqual({ id: EMPLOYER_ID });
      expect(authService.refreshAccessToken).toHaveBeenCalledWith(
        AuthSubjectEnum.EMPLOYER,
        'employer-refresh',
      );
    });

    it('does not use the contact refresh cookie', async () => {
      await get('/test/employer')
        .set(
          'Cookie',
          `${COOKIES.CONTACT_REFRESH_TOKEN_COOKIE}=contact-refresh`,
        )
        .expect(401);

      expect(authService.refreshAccessToken).not.toHaveBeenCalled();
    });
  });

  // Staff and employer routes have no origin check of their own, so a
  // cookie-authenticated write is only refreshed from a trusted origin.
  describe('writes that need a refresh', () => {
    it('refreshes a staff write from a trusted origin', async () => {
      authService.refreshAccessToken.mockResolvedValue({
        accessToken: accessToken(STAFF_ID, AuthSubjectEnum.STAFF),
      });

      const response = await post('/test/staff')
        .set('Cookie', `${COOKIES.STAFF_REFRESH_TOKEN_COOKIE}=staff-refresh`)
        .set('Origin', TRUSTED)
        .expect(200);

      expect(response.body).toEqual({ id: STAFF_ID });
    });

    it('rejects a staff write from an untrusted origin with 403, without refreshing', async () => {
      const response = await post('/test/staff')
        .set('Cookie', `${COOKIES.STAFF_REFRESH_TOKEN_COOKIE}=staff-refresh`)
        .set('Origin', UNTRUSTED)
        .expect(403);

      expect(authService.refreshAccessToken).not.toHaveBeenCalled();
      expect(
        cookieValue(response, COOKIES.STAFF_ACCESS_TOKEN_COOKIE),
      ).toBeUndefined();
    });

    it('rejects a staff write with neither Origin nor Referer with 403', async () => {
      await post('/test/staff')
        .set('Cookie', `${COOKIES.STAFF_REFRESH_TOKEN_COOKIE}=staff-refresh`)
        .expect(403);

      expect(authService.refreshAccessToken).not.toHaveBeenCalled();
    });

    it('keeps the 401 for a write without a refresh cookie, whatever its origin', async () => {
      await post('/test/staff').set('Origin', UNTRUSTED).expect(401);
    });

    it('rejects an employer write from an untrusted origin with 403, without refreshing', async () => {
      await post('/test/employer')
        .set(
          'Cookie',
          `${COOKIES.EMPLOYER_REFRESH_TOKEN_COOKIE}=employer-refresh`,
        )
        .set('Origin', UNTRUSTED)
        .expect(403);

      expect(authService.refreshAccessToken).not.toHaveBeenCalled();
    });
  });
});
