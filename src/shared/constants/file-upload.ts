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

// Candidate profile pictures.
export const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png'];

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
