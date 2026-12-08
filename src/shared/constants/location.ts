// System config key holding a comma-separated list of ISO country codes (e.g. "us,ca,mx")
export const LOCATION_ALLOWED_COUNTRY_CODES_CONFIG_KEY =
  'LOCATION_ALLOWED_COUNTRY_CODES';

// Fallback used when the system config is missing, deactivated, empty or has no valid codes
export const DEFAULT_LOCATION_ALLOWED_COUNTRY_CODES = ['us', 'ca', 'mx'];

// LocationIQ autocomplete accepts a limit from 1 to 20.
export const LOCATION_AUTOCOMPLETE_MAX_LIMIT = 20;
