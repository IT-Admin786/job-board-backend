export const FILE_STORAGE_PROVIDER = Symbol('FILE_STORAGE_PROVIDER');

// Route path local-storage files are served under - used both to mount
// static serving (main.ts) and to build/parse local file URLs (LocalStorageProvider).
export const FILE_UPLOAD_LOCAL_STATIC_PATH = '/uploads';

// Resumes and cover letters are documents only; other candidate documents
// (certificates) may also be scans/photos.
export const DOCUMENT_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

export const DOCUMENT_AND_IMAGE_MIME_TYPES = [
  ...DOCUMENT_MIME_TYPES,
  'image/jpeg',
  'image/png',
];

// Upper bound for reading a stored file back (Cloudinary URL fetch).
export const FILE_READ_TIMEOUT_MS = 15_000;
