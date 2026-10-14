import { MailDriverEnum } from '@/shared/types';

// Thrown by providers when a message could not be delivered. The message is
// safe to log (never contains credentials or upstream response bodies) but is
// still never surfaced to API clients - EmailService maps it to a generic error.
export class MailDeliveryError extends Error {
  constructor(
    readonly driver: MailDriverEnum,
    message: string,
    readonly statusCode?: number,
  ) {
    super(message);
    this.name = MailDeliveryError.name;
  }
}
