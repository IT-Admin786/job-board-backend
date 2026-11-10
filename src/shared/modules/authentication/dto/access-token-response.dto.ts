import { StringField } from '@/shared/decorators';

export class AccessTokenResponseDto {
  @StringField({
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjMifQ.abc123',
  })
  accessToken: string;
}
