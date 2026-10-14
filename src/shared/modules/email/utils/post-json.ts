import { MailDriverEnum } from '@/shared/types';
import { MailDeliveryError } from './mail-delivery.error';

const REQUEST_TIMEOUT_MS = 30000;

// Shared transport for HTTP-API providers. Upstream response bodies are never
// included in the thrown error - they can echo request data back.
export async function postJson(
  driver: MailDriverEnum,
  url: string,
  headers: Record<string, string>,
  body: unknown,
): Promise<Response> {
  let response: Response;

  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    const reason =
      error instanceof Error && error.name === 'TimeoutError'
        ? 'timed out'
        : 'network error';

    throw new MailDeliveryError(driver, `${driver} request failed: ${reason}`);
  }

  if (!response.ok) {
    throw new MailDeliveryError(
      driver,
      `${driver} rejected the message with status ${response.status}`,
      response.status,
    );
  }

  return response;
}
