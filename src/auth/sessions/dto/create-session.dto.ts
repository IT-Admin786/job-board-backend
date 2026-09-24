import {
  BooleanField,
  DateWithTimeZoneField,
  StringField,
  UuidField,
} from '@/shared/decorators';

export class CreateSessionDto {
  @UuidField({
    description: 'contact id',
  })
  contactId: string;

  @StringField({
    description: 'refresh token hash',
    example: 'e2c76b7498b3f76ade1bf67ae914e0cd',
  })
  refreshTokenHash: string;

  @DateWithTimeZoneField({
    description: 'expires at',
    example: '2027-01-01T00:00:00.000Z',
  })
  expiresAt: Date;

  @BooleanField({
    description: 'revoked',
  })
  revoked: boolean;
}
