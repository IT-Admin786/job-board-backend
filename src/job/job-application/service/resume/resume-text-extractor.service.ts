import { mkdirSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { BadRequestException, HttpException, Injectable } from '@nestjs/common';
import * as mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';
import { createWorker } from 'tesseract.js';
import WordExtractor from 'word-extractor';

import { validateJpegDimensions } from '@/job/job-application/service/resume/resume-jpeg-dimension-validator.util';
import { validatePngDimensions } from '@/job/job-application/service/resume/resume-png-dimension-validator.util';
import { extractTextFromRtf } from '@/job/job-application/service/resume/rtf-text-extractor.util';
import { withTimeout } from '@/job/job-application/service/resume/with-timeout.util';
import {
  ResumeFileFormatEnum,
  ResumeTextExtractionResult,
  TextExtractionStatusEnum,
} from '@/job/job-application/types';

const MIN_MEANINGFUL_PDF_TEXT_LENGTH = 20;
const EXTRACTION_TIMEOUT_MS = 15_000;
// OCR is significantly more CPU-intensive than parsing an embedded text
// stream, and its first run per cache directory also pays for a language
// model download (see OCR_CACHE_DIR below), so it gets a longer budget.
const OCR_TIMEOUT_MS = 30_000;
const TIMEOUT_MESSAGE = 'The resume could not be safely processed.';
const OCR_TIMEOUT_MESSAGE = 'Unable to read the uploaded resume.';

// tesseract.js defaults to caching the downloaded language model in the
// process's current working directory, which is a poor default for a server
// process. Use a dedicated, always-writable OS temp subdirectory instead.
const OCR_CACHE_DIR = join(tmpdir(), 'resume-ocr-tessdata');

@Injectable()
export class ResumeTextExtractorService {
  async extract(
    file: Express.Multer.File,
    format: ResumeFileFormatEnum,
  ): Promise<ResumeTextExtractionResult> {
    switch (format) {
      case ResumeFileFormatEnum.PDF:
        return this.extractFromPdf(file.buffer);
      case ResumeFileFormatEnum.DOCX:
        return this.extractFromDocx(file.buffer);
      case ResumeFileFormatEnum.DOC:
        return this.extractFromDoc(file.buffer);
      case ResumeFileFormatEnum.TXT:
        return this.extractFromTxt(file.buffer);
      case ResumeFileFormatEnum.RTF:
        return this.extractFromRtf(file.buffer);
      case ResumeFileFormatEnum.JPEG:
        return this.extractFromOcrImage(file.buffer, validateJpegDimensions);
      case ResumeFileFormatEnum.PNG:
        return this.extractFromOcrImage(file.buffer, validatePngDimensions);
      case ResumeFileFormatEnum.GIF:
        // No OCR capability for GIF in this project.
        return { status: TextExtractionStatusEnum.OCR_NOT_AVAILABLE, text: '' };
    }
  }

  private async extractFromPdf(
    buffer: Buffer,
  ): Promise<ResumeTextExtractionResult> {
    const parser = new PDFParse({ data: buffer });
    try {
      const result = await withTimeout(
        parser.getText(),
        EXTRACTION_TIMEOUT_MS,
        TIMEOUT_MESSAGE,
      );
      const text = (result.text ?? '')
        .replace(/\n?--\s*\d+\s*of\s*\d+\s*--\n?/g, '\n')
        .trim();

      if (text.length < MIN_MEANINGFUL_PDF_TEXT_LENGTH) {
        return { status: TextExtractionStatusEnum.OCR_REQUIRED, text: '' };
      }

      return { status: TextExtractionStatusEnum.SUCCESS, text };
    } catch (error) {
      throw this.toControlledError(error);
    } finally {
      await parser.destroy();
    }
  }

  private async extractFromDocx(
    buffer: Buffer,
  ): Promise<ResumeTextExtractionResult> {
    try {
      const result = await withTimeout(
        mammoth.extractRawText({ buffer }),
        EXTRACTION_TIMEOUT_MS,
        TIMEOUT_MESSAGE,
      );
      return {
        status: TextExtractionStatusEnum.SUCCESS,
        text: result.value.trim(),
      };
    } catch (error) {
      throw this.toControlledError(error);
    }
  }

  private async extractFromDoc(
    buffer: Buffer,
  ): Promise<ResumeTextExtractionResult> {
    try {
      const extractor = new WordExtractor();
      const document = await withTimeout(
        extractor.extract(buffer),
        EXTRACTION_TIMEOUT_MS,
        TIMEOUT_MESSAGE,
      );
      return {
        status: TextExtractionStatusEnum.SUCCESS,
        text: document.getBody().trim(),
      };
    } catch (error) {
      throw this.toControlledError(error);
    }
  }

  private extractFromTxt(buffer: Buffer): ResumeTextExtractionResult {
    return {
      status: TextExtractionStatusEnum.SUCCESS,
      text: buffer.toString('utf-8').trim(),
    };
  }

  private extractFromRtf(buffer: Buffer): ResumeTextExtractionResult {
    const text = extractTextFromRtf(buffer.toString('latin1')).trim();
    return { status: TextExtractionStatusEnum.SUCCESS, text };
  }

  private async extractFromOcrImage(
    buffer: Buffer,
    validateDimensions: (buffer: Buffer) => void,
  ): Promise<ResumeTextExtractionResult> {
    // Reject implausible/decompression-bomb-style dimensions before ever
    // asking the OCR engine to decode the image.
    validateDimensions(buffer);

    try {
      return await withTimeout(
        this.runOcr(buffer),
        OCR_TIMEOUT_MS,
        OCR_TIMEOUT_MESSAGE,
      );
    } catch (error) {
      throw this.toControlledError(error);
    }
  }

  private async runOcr(buffer: Buffer): Promise<ResumeTextExtractionResult> {
    mkdirSync(OCR_CACHE_DIR, { recursive: true });

    const worker = await createWorker('eng', 1, {
      cachePath: OCR_CACHE_DIR,
      // Undefined falls back to tesseract.js's own default (downloading the
      // language model from its CDN and caching it under OCR_CACHE_DIR).
      langPath: process.env.RESUME_OCR_LANG_DATA_PATH,
    });

    try {
      const { data } = await worker.recognize(buffer);
      return {
        status: TextExtractionStatusEnum.SUCCESS,
        text: (data.text ?? '').trim(),
      };
    } finally {
      await worker.terminate();
    }
  }

  private toControlledError(error: unknown): HttpException {
    if (error instanceof HttpException) return error;
    return new BadRequestException('Invalid or corrupted resume file.');
  }
}
