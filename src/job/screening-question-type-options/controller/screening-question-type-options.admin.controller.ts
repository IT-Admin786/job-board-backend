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
  CreateScreeningQuestionTypeOptionDto,
  FindScreeningQuestionTypeOptionDto,
  ScreeningQuestionTypeOptionResponseDto,
  UpdateScreeningQuestionTypeOptionDto,
} from '@/job/screening-question-type-options/dto';
import { ScreeningQuestionTypeOptionsService } from '@/job/screening-question-type-options/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/screening-question-type-options')
@ApiTags('Screening Question Type Options Admin')
@StaffAuth()
export class ScreeningQuestionTypeOptionsAdminController {
  constructor(
    private readonly screeningQuestionTypeOptionsService: ScreeningQuestionTypeOptionsService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Find screening-question-type-options based on filters',
  })
  @ApiPaginationResponse(
    ScreeningQuestionTypeOptionResponseDto,
    'Screening question type options retrieved',
  )
  async findAll(
    @Query() dto: FindScreeningQuestionTypeOptionDto,
  ): Promise<ApiPaginationResponseDto<ScreeningQuestionTypeOptionResponseDto>> {
    const { data, total } =
      await this.screeningQuestionTypeOptionsService.findAll(dto);

    return {
      success: true,
      message: 'Screening question type options retrieved',
      data,
      total,
    };
  }

  @Get(':screeningQuestionTypeOptionId')
  @ApiOperation({
    summary:
      'Find screening-question-type-option based on screening question type option id',
  })
  @ApiSuccessResponse(
    ScreeningQuestionTypeOptionResponseDto,
    'Screening question type option retrieved',
  )
  async findOneById(
    @UuidParam('screeningQuestionTypeOptionId')
    screeningQuestionTypeOptionId: string,
  ): Promise<ApiResponseDto<ScreeningQuestionTypeOptionResponseDto>> {
    const screeningQuestionTypeOption =
      await this.screeningQuestionTypeOptionsService.findById(
        screeningQuestionTypeOptionId,
      );

    return {
      success: true,
      message: 'Screening question type option retrieved',
      data: screeningQuestionTypeOption,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new screening-question-type-option' })
  @ApiCreatedSuccessResponse(
    ScreeningQuestionTypeOptionResponseDto,
    'Screening question type option created',
  )
  async create(
    @Body() dto: CreateScreeningQuestionTypeOptionDto,
  ): Promise<ApiResponseDto<ScreeningQuestionTypeOptionResponseDto>> {
    const screeningQuestionTypeOption =
      await this.screeningQuestionTypeOptionsService.create(dto);

    return {
      success: true,
      message: 'Screening question type option created',
      data: screeningQuestionTypeOption,
    };
  }

  @Put(':screeningQuestionTypeOptionId')
  @ApiOperation({ summary: 'Update screening-question-type-option data' })
  @ApiSuccessResponse(
    ScreeningQuestionTypeOptionResponseDto,
    'Screening question type option updated',
  )
  async update(
    @UuidParam('screeningQuestionTypeOptionId')
    screeningQuestionTypeOptionId: string,
    @Body() dto: UpdateScreeningQuestionTypeOptionDto,
  ): Promise<ApiResponseDto<ScreeningQuestionTypeOptionResponseDto>> {
    const screeningQuestionTypeOption =
      await this.screeningQuestionTypeOptionsService.update(
        screeningQuestionTypeOptionId,
        dto,
      );

    return {
      success: true,
      message: 'Screening question type option updated',
      data: screeningQuestionTypeOption,
    };
  }

  @Patch(':screeningQuestionTypeOptionId/activate')
  @ApiOperation({ summary: 'Activate the screening-question-type-option' })
  @ApiSuccessResponse(
    ScreeningQuestionTypeOptionResponseDto,
    'Screening question type option activated',
  )
  async activate(
    @UuidParam('screeningQuestionTypeOptionId')
    screeningQuestionTypeOptionId: string,
  ): Promise<ApiResponseDto<ScreeningQuestionTypeOptionResponseDto>> {
    const screeningQuestionTypeOption =
      await this.screeningQuestionTypeOptionsService.activate(
        screeningQuestionTypeOptionId,
      );

    return {
      success: true,
      message: 'Screening question type option activated',
      data: screeningQuestionTypeOption,
    };
  }

  @Patch(':screeningQuestionTypeOptionId/deactivate')
  @ApiOperation({
    summary: 'Deactivate the screening-question-type-option',
  })
  @ApiSuccessResponse(
    ScreeningQuestionTypeOptionResponseDto,
    'Screening question type option deactivated',
  )
  async deactivate(
    @UuidParam('screeningQuestionTypeOptionId')
    screeningQuestionTypeOptionId: string,
  ): Promise<ApiResponseDto<ScreeningQuestionTypeOptionResponseDto>> {
    const screeningQuestionTypeOption =
      await this.screeningQuestionTypeOptionsService.deactivate(
        screeningQuestionTypeOptionId,
      );

    return {
      success: true,
      message: 'Screening question type option deactivated',
      data: screeningQuestionTypeOption,
    };
  }

  @Delete(':screeningQuestionTypeOptionId')
  @ApiOperation({ summary: 'Delete screening-question-type-option data' })
  @ApiSuccessResponseNoData('Screening question type option deleted')
  async remove(
    @UuidParam('screeningQuestionTypeOptionId')
    screeningQuestionTypeOptionId: string,
  ): Promise<ApiResponseDto> {
    await this.screeningQuestionTypeOptionsService.delete(
      screeningQuestionTypeOptionId,
    );

    return {
      success: true,
      message: 'Screening question type option deleted',
    };
  }

  @Patch(':screeningQuestionTypeOptionId/restore')
  @ApiOperation({ summary: 'Restore screening-question-type-option data' })
  @ApiSuccessResponseNoData('Screening question type option restored')
  async restore(
    @UuidParam('screeningQuestionTypeOptionId')
    screeningQuestionTypeOptionId: string,
  ): Promise<ApiResponseDto> {
    await this.screeningQuestionTypeOptionsService.restore(
      screeningQuestionTypeOptionId,
    );

    return {
      success: true,
      message: 'Screening question type option restored',
    };
  }
}
