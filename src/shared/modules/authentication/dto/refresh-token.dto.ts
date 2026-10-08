import { StringField } from '@/shared/decorators';

// Body is optional — browsers send the refresh token via its httpOnly
// cookie; API clients that don't use cookies pass it here instead.
export class RefreshTokenDto {
  @StringField({
    description:
      'Refresh token. Optional when the refresh token cookie is sent instead.',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjMifQ.abc123',
    optional: true,
  })
  refreshToken?: string;
}
