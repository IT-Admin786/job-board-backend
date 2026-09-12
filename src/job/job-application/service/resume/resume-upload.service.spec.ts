import { BadRequestException } from '@nestjs/common';

import { ResumeFileValidatorService } from '@/job/job-application/service/resume/resume-file-validator.service';
import {
  ResumeMalwareScannerService,
  ResumeMalwareScanStatusEnum,
} from '@/job/job-application/service/resume/resume-malware-scanner.service';
import { ResumeParserService } from '@/job/job-application/service/resume/resume-parser.service';
import { buildMulterFile } from '@/job/job-application/service/resume/resume-test.spec-helper';
import { ResumeTextExtractorService } from '@/job/job-application/service/resume/resume-text-extractor.service';
import { ResumeUploadService } from '@/job/job-application/service/resume/resume-upload.service';
import {
  ResumeFileFormatEnum,
  TextExtractionStatusEnum,
} from '@/job/job-application/types';

describe('ResumeUploadService', () => {
  let validateMock: jest.Mock;
  let scanMock: jest.Mock;
  let isScanRequiredMock: jest.Mock;
  let extractMock: jest.Mock;
  let parseMock: jest.Mock;
  let buildEmptyResultMock: jest.Mock;
  let service: ResumeUploadService;

  beforeEach(() => {
    validateMock = jest.fn().mockReturnValue({
      format: ResumeFileFormatEnum.PDF,
      fileName: 'resume.pdf',
    });
    scanMock = jest
      .fn()
      .mockResolvedValue({ status: ResumeMalwareScanStatusEnum.CLEAN });
    isScanRequiredMock = jest.fn().mockReturnValue(false);
    extractMock = jest.fn().mockResolvedValue({
      status: TextExtractionStatusEnum.SUCCESS,
      text: 'Jane Doe jane@example.com',
    });
    parseMock = jest.fn().mockReturnValue({
      firstName: 'Jane',
      middleName: null,
      lastName: 'Doe',
      email: 'jane@example.com',
      primaryMobile: null,
      alternateMobile: null,
      yearsOfExperience: null,
      gender: null,
      dob: null,
    });
    buildEmptyResultMock = jest.fn().mockReturnValue({
      firstName: null,
      middleName: null,
      lastName: null,
      email: null,
      primaryMobile: null,
      alternateMobile: null,
      yearsOfExperience: null,
      gender: null,
      dob: null,
    });

    const fileValidator = {
      validate: validateMock,
    } as unknown as ResumeFileValidatorService;
    const malwareScanner = {
      scan: scanMock,
      isScanRequired: isScanRequiredMock,
    } as unknown as ResumeMalwareScannerService;
    const textExtractor = {
      extract: extractMock,
    } as unknown as ResumeTextExtractorService;
    const resumeParser = {
      parse: parseMock,
      buildEmptyResult: buildEmptyResultMock,
    } as unknown as ResumeParserService;

    service = new ResumeUploadService(
      fileValidator,
      malwareScanner,
      textExtractor,
      resumeParser,
    );
  });

  it('validates, scans, extracts and parses on the happy path', async () => {
    const file = buildMulterFile();
    const result = await service.processResume(file);

    expect(validateMock).toHaveBeenCalledWith(file);
    expect(scanMock).toHaveBeenCalledWith(file.buffer);
    expect(extractMock).toHaveBeenCalledWith(file, ResumeFileFormatEnum.PDF);
    expect(parseMock).toHaveBeenCalledWith('Jane Doe jane@example.com');
    expect(result).toEqual({
      firstName: 'Jane',
      middleName: null,
      lastName: 'Doe',
      email: 'jane@example.com',
      primaryMobile: null,
      alternateMobile: null,
      yearsOfExperience: null,
      gender: null,
      dob: null,
    });
  });

  it('rejects with a safe message when the scanner detects malware', async () => {
    scanMock.mockResolvedValue({
      status: ResumeMalwareScanStatusEnum.INFECTED,
    });

    await expect(service.processResume(buildMulterFile())).rejects.toThrow(
      new BadRequestException(
        'The uploaded resume failed security validation.',
      ),
    );
    expect(extractMock).not.toHaveBeenCalled();
  });

  it('rejects when the scanner is unavailable and scanning is required', async () => {
    scanMock.mockResolvedValue({
      status: ResumeMalwareScanStatusEnum.SCAN_UNAVAILABLE,
    });
    isScanRequiredMock.mockReturnValue(true);

    await expect(service.processResume(buildMulterFile())).rejects.toThrow(
      new BadRequestException('The resume could not be safely processed.'),
    );
    expect(extractMock).not.toHaveBeenCalled();
  });

  it('proceeds when the scanner is unavailable but scanning is not required', async () => {
    scanMock.mockResolvedValue({
      status: ResumeMalwareScanStatusEnum.SCAN_UNAVAILABLE,
    });
    isScanRequiredMock.mockReturnValue(false);

    await expect(
      service.processResume(buildMulterFile()),
    ).resolves.toBeDefined();
    expect(extractMock).toHaveBeenCalled();
  });

  it('treats an unexpected scanner error as SCAN_UNAVAILABLE rather than crashing', async () => {
    scanMock.mockRejectedValue(new Error('scanner process crashed'));
    isScanRequiredMock.mockReturnValue(false);

    await expect(
      service.processResume(buildMulterFile()),
    ).resolves.toBeDefined();
  });

  it('propagates a required-scan rejection even if the scanner throws unexpectedly', async () => {
    scanMock.mockRejectedValue(new Error('scanner process crashed'));
    isScanRequiredMock.mockReturnValue(true);

    await expect(service.processResume(buildMulterFile())).rejects.toThrow(
      BadRequestException,
    );
  });

  it('returns an empty result without parsing when OCR is required (scanned PDF)', async () => {
    extractMock.mockResolvedValue({
      status: TextExtractionStatusEnum.OCR_REQUIRED,
      text: '',
    });

    const result = await service.processResume(buildMulterFile());

    expect(parseMock).not.toHaveBeenCalled();
    expect(buildEmptyResultMock).toHaveBeenCalled();
    expect(result).toEqual({
      firstName: null,
      middleName: null,
      lastName: null,
      email: null,
      primaryMobile: null,
      alternateMobile: null,
      yearsOfExperience: null,
      gender: null,
      dob: null,
    });
  });

  it('returns an empty result without parsing when OCR is not available (image upload)', async () => {
    extractMock.mockResolvedValue({
      status: TextExtractionStatusEnum.OCR_NOT_AVAILABLE,
      text: '',
    });

    const result = await service.processResume(buildMulterFile());

    expect(parseMock).not.toHaveBeenCalled();
    expect(result).toEqual({
      firstName: null,
      middleName: null,
      lastName: null,
      email: null,
      primaryMobile: null,
      alternateMobile: null,
      yearsOfExperience: null,
      gender: null,
      dob: null,
    });
  });

  it('converts an unexpected parser crash into a controlled 400 rather than a 500', async () => {
    parseMock.mockImplementation(() => {
      throw new Error('regex engine exploded');
    });

    await expect(service.processResume(buildMulterFile())).rejects.toThrow(
      new BadRequestException('The resume could not be safely processed.'),
    );
  });

  it('lets an HttpException raised inside the parser pass through unchanged', async () => {
    parseMock.mockImplementation(() => {
      throw new BadRequestException('specific parser rejection');
    });

    await expect(service.processResume(buildMulterFile())).rejects.toThrow(
      'specific parser rejection',
    );
  });

  it('propagates file validation failures without running the scanner or extractor', async () => {
    validateMock.mockImplementation(() => {
      throw new BadRequestException('Unsupported resume file format.');
    });

    await expect(service.processResume(buildMulterFile())).rejects.toThrow(
      'Unsupported resume file format.',
    );
    expect(scanMock).not.toHaveBeenCalled();
    expect(extractMock).not.toHaveBeenCalled();
  });
});
