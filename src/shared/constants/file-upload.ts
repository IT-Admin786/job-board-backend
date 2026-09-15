export const FILE_STORAGE_PROVIDER = Symbol('FILE_STORAGE_PROVIDER');

// Route path local-storage files are served under - used both to mount
// static serving (main.ts) and to build/parse local file URLs (LocalStorageProvider).
export const FILE_UPLOAD_LOCAL_STATIC_PATH = '/uploads';
