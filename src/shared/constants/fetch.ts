// Messages of the TypeError that Node's fetch (undici) rejects with: the
// request failing (DNS, refused connection, TLS, ...), or the connection
// dropping while the response body is read (response.arrayBuffer(), .json()).
export const FETCH_FAILURE_MESSAGES = ['fetch failed', 'terminated'];

// Name of the DOMException fetch rejects with when the request's
// AbortSignal.timeout() signal fires.
export const FETCH_TIMEOUT_ERROR_NAME = 'TimeoutError';

export const UPSTREAM_FAILURE_MESSAGE = 'Upstream service is unavailable';
export const UPSTREAM_TIMEOUT_MESSAGE = 'Upstream service timed out';
