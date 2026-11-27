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
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  CreateScreeningQuestionOptionDto,
  FindScreeningQuestionOptionDto,
  ScreeningQuestionOptionResponseDto,
  UpdateScreeningQuestionOptionDto,
} from '@/job/screening-question-options/dto';
import { ScreeningQuestionOptionsService } from '@/job/screening-question-options/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/screening-question-options')
@ApiTags('Screening Question Options Admin')
@StaffAuth()
export class ScreeningQuestionOptionsAdminController {
  constructor(
    private readonly screeningQuestionOptionsService: ScreeningQuestionOptionsService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Find screening-question-options based on filters',
  })
  @ApiPaginationResponse(
    ScreeningQuestionOptionResponseDto,
    'Screening question options retrieved',
  )
  async findAll(
    @Query() dto: FindScreeningQuestionOptionDto,
  ): Promise<ApiPaginationResponseDto<ScreeningQuestionOptionResponseDto>> {
    const { data, total } =
      await this.screeningQuestionOptionsService.findAll(dto);

    return {
      success: true,
      message: 'Screening question options retrieved',
      data,
      total,
    };
  }

  @Get(':screeningQuestionOptionId')
  @ApiOperation({
    summary:
      'Find screening-question-option based on screening question option id',
  })
  @ApiSuccessResponse(
    ScreeningQuestionOptionResponseDto,
    'Screening question option retrieved',
  )
  async findOneById(
    @UuidParam('screeningQuestionOptionId')
    screeningQuestionOptionId: string,
  ): Promise<ApiResponseDto<ScreeningQuestionOptionResponseDto>> {
    const screeningQuestionOption =
      await this.screeningQuestionOptionsService.findById(
        screeningQuestionOptionId,
      );

    return {
      success: true,
      message: 'Screening question option retrieved',
      data: screeningQuestionOption,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new screening-question-option' })
  @ApiCreatedSuccessResponse(
    ScreeningQuestionOptionResponseDto,
    'Screening question option created',
  )
  async create(
    @Body() dto: CreateScreeningQuestionOptionDto,
  ): Promise<ApiResponseDto<ScreeningQuestionOptionResponseDto>> {
    const screeningQuestionOption =
      await this.screeningQuestionOptionsService.create(dto);

    return {
      success: true,
      message: 'Screening question option created',
      data: screeningQuestionOption,
    };
  }

  @Put(':screeningQuestionOptionId')
  @ApiOperation({ summary: 'Update screening-question-option data' })
  @ApiSuccessResponse(
    ScreeningQuestionOptionResponseDto,
    'Screening question option updated',
  )
  async update(
    @UuidParam('screeningQuestionOptionId')
    screeningQuestionOptionId: string,
    @Body() dto: UpdateScreeningQuestionOptionDto,
  ): Promise<ApiResponseDto<ScreeningQuestionOptionResponseDto>> {
    const screeningQuestionOption =
      await this.screeningQuestionOptionsService.update(
        screeningQuestionOptionId,
        dto,
      );

    return {
      success: true,
      message: 'Screening question option updated',
      data: screeningQuestionOption,
    };
  }

  @Delete(':screeningQuestionOptionId')
  @ApiOperation({ summary: 'Delete screening-question-option data' })
  @ApiSuccessResponseNoData('Screening question option deleted')
  async remove(
    @UuidParam('screeningQuestionOptionId')
    screeningQuestionOptionId: string,
  ): Promise<ApiResponseDto> {
    await this.screeningQuestionOptionsService.delete(
      screeningQuestionOptionId,
    );

    return {
      success: true,
      message: 'Screening question option deleted',
    };
  }

  @Patch(':screeningQuestionOptionId/restore')
  @ApiOperation({ summary: 'Restore screening-question-option data' })
  @ApiSuccessResponseNoData('Screening question option restored')
  async restore(
    @UuidParam('screeningQuestionOptionId')
    screeningQuestionOptionId: string,
  ): Promise<ApiResponseDto> {
    await this.screeningQuestionOptionsService.restore(
      screeningQuestionOptionId,
    );

    return {
      success: true,
      message: 'Screening question option restored',
    };
  }
}
