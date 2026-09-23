import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import {
  CreateMobileNumberDto,
  FindMobileNumberDto,
  MobileNumberResponseDto,
  UpdateMobileNumberDto,
} from '@/auth/mobile-numbers/dto';
import { MobileNumbersService } from '@/auth/mobile-numbers/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';

@Controller('admin/mobile-numbers')
@ApiTags('Admin Mobile Numbers')
export class MobileNumbersController {
  constructor(private readonly mobileNumbersService: MobileNumbersService) {}

  @Get()
  @ApiPaginationResponse(
    MobileNumberResponseDto,
    'Mobile-numbers found successfully',
  )
  async findAll(
    @Query() dto: FindMobileNumberDto,
  ): Promise<ApiPaginationResponseDto<MobileNumberResponseDto>> {
    const { data, total } = await this.mobileNumbersService.findAll(dto);

    return {
      success: true,
      message: 'Mobile-numbers found successfully',
      data,
      total,
    };
  }

  @Get(':mobileNumberId')
  @ApiSuccessResponse(
    MobileNumberResponseDto,
    'Mobile-number found successfully',
  )
  async findById(
    @UuidParam('mobileNumberId') mobileNumberId: string,
  ): Promise<ApiResponseDto<MobileNumberResponseDto>> {
    const mobileNumber =
      await this.mobileNumbersService.findById(mobileNumberId);

    return {
      success: true,
      message: 'Mobile-number found successfully',
      data: mobileNumber,
    };
  }

  @Post()
  @ApiCreatedSuccessResponse(
    MobileNumberResponseDto,
    'Mobile-number created successfully',
  )
  async create(
    @Body() dto: CreateMobileNumberDto,
  ): Promise<ApiResponseDto<MobileNumberResponseDto>> {
    const mobileNumber = await this.mobileNumbersService.create(dto);

    return {
      success: true,
      message: 'Mobile-number created successfully',
      data: mobileNumber,
    };
  }

  @Put(':mobileNumberId')
  @ApiSuccessResponse(
    MobileNumberResponseDto,
    'Mobile-number updated successfully',
  )
  async update(
    @UuidParam('mobileNumberId') mobileNumberId: string,
    @Body() dto: UpdateMobileNumberDto,
  ): Promise<ApiResponseDto<MobileNumberResponseDto>> {
    const mobileNumber = await this.mobileNumbersService.update(
      mobileNumberId,
      dto,
    );
    return {
      success: true,
      message: 'Mobile-number updated successfully',
      data: mobileNumber,
    };
  }

  @Delete(':mobileNumberId')
  @ApiSuccessResponseNoData('Mobile-number deleted successfully')
  async delete(
    @UuidParam('mobileNumberId') mobileNumberId: string,
  ): Promise<ApiResponseDto<MobileNumberResponseDto>> {
    await this.mobileNumbersService.delete(mobileNumberId);

    return {
      success: true,
      message: 'Mobile-number deleted successfully',
    };
  }

  @Patch(':mobileNumberId/restore')
  @ApiSuccessResponseNoData('Mobile-number restored successfully')
  async restore(
    @UuidParam('mobileNumberId') mobileNumberId: string,
  ): Promise<ApiResponseDto<MobileNumberResponseDto>> {
    await this.mobileNumbersService.restore(mobileNumberId);

    return {
      success: true,
      message: 'Mobile-number restored successfully',
    };
  }
}
