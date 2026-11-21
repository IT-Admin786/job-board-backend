export const FILE_STORAGE_PROVIDER = Symbol('FILE_STORAGE_PROVIDER');

// Route path local-storage files are served under - used both to mount
// static serving (main.ts) and to build/parse local file URLs (LocalStorageProvider).
export const FILE_UPLOAD_LOCAL_STATIC_PATH = '/uploads';

// Resumes and cover letters are documents only; other candidate documents
// (certificates) may also be scans/photos.
export const DOCUMENT_MIME_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

export const DOCUMENT_AND_IMAGE_MIME_TYPES = [
  ...DOCUMENT_MIME_TYPES,
  'image/jpeg',
  'image/png',
];

// Job-application resume / cover letter uploads: PDF, DOC, DOCX, JPG, JPEG
// and PNG, with a filename extension matching the type.
export const CANDIDATE_FILE_OPTIONS = {
  mimeTypes: DOCUMENT_AND_IMAGE_MIME_TYPES,
  matchExtension: true,
};

// Upper bound for reading a stored file back (Cloudinary URL fetch).
export const FILE_READ_TIMEOUT_MS = 15_000;

// Stored files get their extension from the validated mime type, never from
// the client's filename - otherwise a file named "cv.html" would be served
// from /uploads as HTML. Covers every type an upload route accepts; any
// other type is stored without an extension (served as a download).
export const FILE_EXTENSION_BY_MIME_TYPE: Record<string, string> = {
  'application/pdf': '.pdf',
  'application/msword': '.doc',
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

// Filename extensions accepted for each candidate upload type - checked when
// an upload sets matchExtension (see ParseFileValidations).
export const FILE_EXTENSIONS_BY_MIME_TYPE: Record<string, string[]> = {
  'application/pdf': ['.pdf'],
  'application/msword': ['.doc'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': [
    '.docx',
  ],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
};
