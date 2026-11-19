// Plain (non-HTTP) storage errors - callers translate them into HTTP
// exceptions, so providers stay independent of the transport layer.
export class PrivateFileNotFoundError extends Error {
  constructor(key: string) {
    super(`Private file "${key}" not found`);
    this.name = 'PrivateFileNotFoundError';
  }
}

export class PrivateFileTooLargeError extends Error {
  constructor(key: string, maxSize: number) {
    super(`Private file "${key}" is larger than ${maxSize} bytes`);
    this.name = 'PrivateFileTooLargeError';
  }
}
