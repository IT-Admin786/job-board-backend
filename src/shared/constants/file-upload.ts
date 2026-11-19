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

// Upper bound for reading a private file back (Cloudinary signed URL fetch).
export const PRIVATE_FILE_READ_TIMEOUT_MS = 15_000;

// Lifetime of a signed private-file download URL.
export const PRIVATE_FILE_URL_TTL_SECONDS = 5 * 60;

// Stored files get their extension from the validated mime type, never from
// the client's filename - otherwise a file named "cv.html" would be served
// from /uploads as HTML. Covers every type an upload route accepts; any
// other type is stored without an extension (served as a download).
export const FILE_EXTENSION_BY_MIME_TYPE: Record<string, string> = {
  'application/pdf': '.pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
    '.docx',
  'application/vnd.ms-excel': '.xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation':
    '.pptx',
  'application/zip': '.zip',
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'text/plain': '.txt',
  'text/csv': '.csv',
};

// Public upload folders whose files are always downloaded, never rendered
// inline by the browser (see main.ts).
export const ATTACHMENT_ONLY_UPLOAD_FOLDERS = ['resumes', 'cover-letters'];
