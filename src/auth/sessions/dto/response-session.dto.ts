import { DateField, StringField, UuidField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class SessionResponseDto extends BaseResponseDto {
  @UuidField({
    description: 'session id',
  })
  sessionId: string;

  @UuidField({
    description: 'contact id',
  })
  contactId: string;

  @StringField({
    description: 'refresh token hash',
  })
  refreshTokenHash: string;

  @DateField({
    description: 'expires at',
  })
  expiresAt: Date;

  @DateField({
    description: 'revoked at',
  })
  revokedAt: Date | null;
}
