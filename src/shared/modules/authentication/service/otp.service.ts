import { randomInt } from 'crypto';
import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import argon2 from 'argon2';
import { addMinutes } from 'date-fns';
import { EntityManager } from 'typeorm';

import { VerificationTokensService } from '@/auth/verification-tokens/service';
import { SystemConfigsService } from '@/common/system-configs/service';
import { VERIFICATION_OTP_EXPIRY_CONFIG_KEY } from '@/shared/constants';
import { VerificationTokenPurposeEnum } from '@/shared/types';

const OTP_RESEND_COOLDOWN_MINUTES = 1;
const MAX_OTP_ATTEMPTS = 5;
// Per contact and purpose, in 24 hours; see createWithinLimits().
const MAX_DAILY_OTPS = 10;
const FAILED_OTP_ATTEMPTS =
  'Too many incorrect attempts, please request a new otp';
const RESEND_TOO_SOON = `Please wait ${OTP_RESEND_COOLDOWN_MINUTES} minute before requesting a new otp`;
const TOO_MANY_DAILY_OTPS = 'Too many otp requests, please try again tomorrow';

// One-time codes of a contact, one live code per purpose. The caller sends
// the code.
@Injectable()
export class OtpService {
  private readonly logger = new Logger(OtpService.name);

  constructor(
    private readonly verificationTokensService: VerificationTokensService,
    private readonly systemConfigService: SystemConfigsService,
  ) {}

  // Creates a code for the email it will be sent to, replacing any
  // earlier unused one for the purpose.
  async create(
    contactId: string,
    purpose: VerificationTokenPurposeEnum,
    sentTo: string,
  ) {
    const { otp, token } = await this.build(contactId, purpose, sentTo);

    await this.verificationTokensService.deleteAllForContact(
      contactId,
      purpose,
    );

    await this.verificationTokensService.create({ ...token, used: false });

    return otp;
  }

  // Same as create(), for logged in requests: refused with a 429 inside the
  // resend cooldown or after MAX_DAILY_OTPS. Codes already used, or
  // invalidated by wrong guesses, count too, so neither resets the limits.
  // The token's hash is for discard(), when the code can't be sent.
  async createWithinLimits(
    contactId: string,
    purpose: VerificationTokenPurposeEnum,
    sentTo: string,
  ) {
    const { otp, token } = await this.build(contactId, purpose, sentTo);
    const exceeded = await this.verificationTokensService.replaceWithinLimits(
      { ...token, usedAt: null },
      {
        cooldownMinutes: OTP_RESEND_COOLDOWN_MINUTES,
        dailyMax: MAX_DAILY_OTPS,
      },
    );

    if (exceeded !== null) {
      throw new HttpException(
        exceeded === 'cooldown' ? RESEND_TOO_SOON : TOO_MANY_DAILY_OTPS,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return { otp, tokenHash: token.tokenHash };
  }

  // Forgets a code that could not be sent, so it isn't held against the
  // contact's limits.
  async discard(tokenHash: string, purpose: VerificationTokenPurposeEnum) {
    await this.verificationTokensService.discard(tokenHash, purpose);
  }

  private async build(
    contactId: string,
    purpose: VerificationTokenPurposeEnum,
    sentTo: string,
  ) {
    const otp = randomInt(100000, 1000000).toString();
    const expiryMinutes = await this.getExpiryMinutes(
      VERIFICATION_OTP_EXPIRY_CONFIG_KEY,
    );

    return {
      otp,
      token: {
        contactId,
        purpose,
        tokenHash: await argon2.hash(this.hashInput(sentTo, otp)),
        expiresAt: addMinutes(new Date(), expiryMinutes).toISOString(),
      },
    };
  }

  // Checks a code and uses it up.
  async verify(
    contactId: string,
    purpose: VerificationTokenPurposeEnum,
    sentTo: string,
    otp: number,
    incorrectMessage: string,
  ) {
    const tokenHash = await this.check(
      contactId,
      purpose,
      sentTo,
      otp,
      incorrectMessage,
    );

    await this.consume(tokenHash, purpose, incorrectMessage);
  }

  // Checks the latest code for the purpose against the email it was sent to
  // (see hashInput()). It is invalidated after MAX_OTP_ATTEMPTS wrong guesses.
  // Returns the token's hash for consume(): until then the code still works.
  async check(
    contactId: string,
    purpose: VerificationTokenPurposeEnum,
    sentTo: string,
    otp: number,
    incorrectMessage: string,
  ) {
    const verificationToken = await this.verificationTokensService.findLatest(
      contactId,
      purpose,
    );

    if (verificationToken === null) {
      throw new BadRequestException(incorrectMessage);
    }

    if (verificationToken.failedAttempts >= MAX_OTP_ATTEMPTS) {
      throw new BadRequestException(FAILED_OTP_ATTEMPTS);
    }

    if (new Date() > verificationToken.expiresAt) {
      throw new BadRequestException(
        'Otp has expired, please request a new one.',
      );
    }

    // Counted before the code is checked, so concurrent guesses can't get
    // more than MAX_OTP_ATTEMPTS checked between them.
    const attempts =
      await this.verificationTokensService.incrementFailedAttempts(
        verificationToken,
      );

    if (attempts > MAX_OTP_ATTEMPTS) {
      throw new BadRequestException(FAILED_OTP_ATTEMPTS);
    }

    const isHashValid = await argon2.verify(
      verificationToken.tokenHash,
      this.hashInput(sentTo, otp.toString()),
    );

    if (!isHashValid) {
      if (attempts >= MAX_OTP_ATTEMPTS) {
        // Only this code: a newer one may have replaced it meanwhile.
        await this.verificationTokensService.consume(
          verificationToken.tokenHash,
          purpose,
        );
        throw new BadRequestException(FAILED_OTP_ATTEMPTS);
      }

      throw new BadRequestException(incorrectMessage);
    }

    return verificationToken.tokenHash;
  }

  // Uses up a checked code, in the caller's transaction if there is one. One
  // statement, so of two concurrent requests with the right code only one
  // passes.
  async consume(
    tokenHash: string,
    purpose: VerificationTokenPurposeEnum,
    incorrectMessage: string,
    manager?: EntityManager,
  ) {
    const isConsumed = await this.verificationTokensService.consume(
      tokenHash,
      purpose,
      manager,
    );

    if (!isConsumed) {
      throw new BadRequestException(incorrectMessage);
    }
  }

  // True while the last token for the purpose is younger than
  // OTP_RESEND_COOLDOWN_MINUTES.
  async isInResendCooldown(
    contactId: string,
    purpose: VerificationTokenPurposeEnum,
  ) {
    const lastToken = await this.verificationTokensService.findLatest(
      contactId,
      purpose,
    );

    return (
      lastToken !== null &&
      new Date() < addMinutes(lastToken.createdAt, OTP_RESEND_COOLDOWN_MINUTES)
    );
  }

  // For logged in requests, where a 429 leaks nothing.
  async assertResendCooldown(
    contactId: string,
    purpose: VerificationTokenPurposeEnum,
  ) {
    if (await this.isInResendCooldown(contactId, purpose)) {
      throw new HttpException(RESEND_TOO_SOON, HttpStatus.TOO_MANY_REQUESTS);
    }
  }

  // An expiry time in minutes from common.system_configs, for codes and
  // emailed links. Missing or invalid is a server misconfiguration, so it is
  // logged and answered with a 500.
  async getExpiryMinutes(configKey: string): Promise<number> {
    const minutes = Number(
      await this.systemConfigService.findActiveValueByKey(configKey),
    );

    if (Number.isNaN(minutes) || minutes === 0) {
      this.logger.error(`Please set ${configKey}`);
      throw new InternalServerErrorException();
    }

    if (!Number.isSafeInteger(minutes) || minutes < 0) {
      this.logger.error(`${configKey} must be a positive integer`);
      throw new InternalServerErrorException();
    }

    return minutes;
  }

  // The code is hashed together with the email it is sent to, so a
  // code sent to one can't be used to verify another.
  private hashInput(sentTo: string, otp: string) {
    return `${sentTo.toLowerCase()}:${otp}`;
  }
}
