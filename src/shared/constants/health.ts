// Injection token for the Redis client used only by the readiness check.
export const HEALTH_REDIS_CLIENT = Symbol('HEALTH_REDIS_CLIENT');

// Path of the health controller (under the global /api/{version} prefix).
export const HEALTH_PATH = 'health';

// How long a dependency may take to answer a readiness ping, in ms.
export const HEALTH_CHECK_TIMEOUT_MS = 1500;
