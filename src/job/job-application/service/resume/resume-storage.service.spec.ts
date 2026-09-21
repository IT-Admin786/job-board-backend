import { LocalStorageProvider } from '@/shared/modules/file-upload/providers';
import { ResumeStorageService } from './resume-storage.service';

describe('ResumeStorageService', () => {
  it('should be defined', () => {
    expect(new ResumeStorageService(new LocalStorageProvider())).toBeDefined();
  });
});
