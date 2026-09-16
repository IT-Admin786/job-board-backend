import { Controller, Get, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { MetricsResponseDto } from '@/global/dto';
import { GlobalService } from '@/global/service';
import {
  ApiSuccessResponse,
  UploadedFile,
  UploadFile,
} from '@/shared/decorators';
import { ApiResponseDto } from '@/shared/dto';
import { FileUploadService } from '@/shared/modules';

@Controller('global')
@ApiTags('Public Common routes')
export class GlobalController {
  constructor(
    private readonly appService: GlobalService,
    private readonly fileUploadService: FileUploadService,
  ) {}

  @Get('metrics')
  @ApiSuccessResponse(MetricsResponseDto, 'Fetched metrics successfully')
  async getMetrics(): Promise<ApiResponseDto<MetricsResponseDto>> {
    const data = await this.appService.getMetrics();

    return {
      success: true,
      message: 'Fetched metrics successfully',
      data,
    };
  }

  @Post('upload')
  @UploadFile('file')
  async upload(@UploadedFile() file: Express.Multer.File) {
    return this.fileUploadService.upload(file, 'test');
  }
}
