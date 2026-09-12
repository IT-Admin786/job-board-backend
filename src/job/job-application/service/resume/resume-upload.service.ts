import {
  BadRequestException,
  HttpException,
  Injectable,
  Logger,
} from '@nestjs/common';

import { ResumeFileValidatorService } from '@/job/job-application/service/resume/resume-file-validator.service';
import {
  ResumeMalwareScannerService,
  ResumeMalwareScanResult,
  ResumeMalwareScanStatusEnum,
} from '@/job/job-application/service/resume/resume-malware-scanner.service';
import { ResumeParserService } from '@/job/job-application/service/resume/resume-parser.service';
import { ResumeTextExtractorService } from '@/job/job-application/service/resume/resume-text-extractor.service';
import {
  ParsedResumeFields,
  TextExtractionStatusEnum,
} from '@/job/job-application/types';

@Injectable()
export class ResumeUploadService {
  private readonly logger = new Logger(ResumeUploadService.name);

  constructor(
    private readonly fileValidator: ResumeFileValidatorService,
    private readonly malwareScanner: ResumeMalwareScannerService,
    private readonly textExtractor: ResumeTextExtractorService,
    private readonly resumeParser: ResumeParserService,
  ) {}

  async processResume(
    file: Express.Multer.File | undefined,
  ): Promise<ParsedResumeFields> {
    const { format } = this.fileValidator.validate(file);
    const uploadedFile = file as Express.Multer.File;

    await this.runMalwareScan(uploadedFile.buffer);

    const extraction = await this.textExtractor.extract(uploadedFile, format);
    if (extraction.status !== TextExtractionStatusEnum.SUCCESS) {
      return this.resumeParser.buildEmptyResult();
    }

    return this.parseSafely(extraction.text);
  }

  private async runMalwareScan(buffer: Buffer): Promise<void> {
    const result = await this.safelyRunScan(buffer);

    if (result.status === ResumeMalwareScanStatusEnum.INFECTED) {
      throw new BadRequestException(
        'The uploaded resume failed security validation.',
      );
    }

    if (
      result.status === ResumeMalwareScanStatusEnum.SCAN_UNAVAILABLE &&
      this.malwareScanner.isScanRequired()
    ) {
      throw new BadRequestException(
        'The resume could not be safely processed.',
      );
    }
  }

  private async safelyRunScan(
    buffer: Buffer,
  ): Promise<ResumeMalwareScanResult> {
    try {
      return await this.malwareScanner.scan(buffer);
    } catch (error) {
      this.logger.warn(
        `Malware scan failed unexpectedly: ${error instanceof Error ? error.message : String(error)}`,
      );
      return { status: ResumeMalwareScanStatusEnum.SCAN_UNAVAILABLE };
    }
  }

  private parseSafely(text: string): ParsedResumeFields {
    try {
      return this.resumeParser.parse(text);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new BadRequestException(
        'The resume could not be safely processed.',
      );
    }
  }
}
