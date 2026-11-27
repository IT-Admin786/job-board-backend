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
  CreateScreeningQuestionDto,
  FindScreeningQuestionDto,
  ScreeningQuestionResponseDto,
  UpdateScreeningQuestionDto,
} from '@/job/screening-questions/dto';
import { ScreeningQuestionsEntity } from '@/job/screening-questions/entity';
import { ScreeningQuestionsService } from '@/job/screening-questions/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/screening-questions')
@ApiTags('Screening Questions Admin')
@StaffAuth()
export class ScreeningQuestionsAdminController {
  constructor(
    private readonly screeningQuestionsService: ScreeningQuestionsService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Find screening-questions based on filters',
  })
  @ApiPaginationResponse(
    ScreeningQuestionResponseDto,
    'Screening questions fetched successfully',
  )
  async findAll(
    @Query() dto: FindScreeningQuestionDto,
  ): Promise<ApiPaginationResponseDto<ScreeningQuestionsEntity>> {
    const { data, total } = await this.screeningQuestionsService.findAll(dto);

    return {
      success: true,
      message: 'Screening questions fetched successfully',
      data,
      total,
    };
  }

  @Get(':screeningQuestionId')
  @ApiOperation({
    summary: 'Find screening-question based on screening question id',
  })
  @ApiSuccessResponse(
    ScreeningQuestionResponseDto,
    'Screening question found successfully',
  )
  async findOneById(
    @UuidParam('screeningQuestionId') screeningQuestionId: string,
  ): Promise<ApiResponseDto<ScreeningQuestionsEntity>> {
    const screeningQuestion =
      await this.screeningQuestionsService.findById(screeningQuestionId);

    return {
      success: true,
      message: 'Screening question found successfully',
      data: screeningQuestion,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new screening-question' })
  @ApiCreatedSuccessResponse(
    ScreeningQuestionResponseDto,
    'Screening question created successfully',
  )
  async create(
    @Body() dto: CreateScreeningQuestionDto,
  ): Promise<ApiResponseDto<ScreeningQuestionsEntity>> {
    const screeningQuestion = await this.screeningQuestionsService.create(dto);

    return {
      success: true,
      message: 'Screening question created successfully',
      data: screeningQuestion,
    };
  }

  @Put(':screeningQuestionId')
  @ApiOperation({ summary: 'Update screening-question data' })
  @ApiSuccessResponse(
    ScreeningQuestionResponseDto,
    'Screening question updated successfully',
  )
  async update(
    @UuidParam('screeningQuestionId') screeningQuestionId: string,
    @Body() dto: UpdateScreeningQuestionDto,
  ): Promise<ApiResponseDto<ScreeningQuestionsEntity>> {
    const screeningQuestion = await this.screeningQuestionsService.update(
      screeningQuestionId,
      dto,
    );

    return {
      success: true,
      message: 'Screening question updated successfully',
      data: screeningQuestion,
    };
  }

  @Patch(':screeningQuestionId/activate')
  @ApiOperation({ summary: 'Activate the screening-question' })
  @ApiSuccessResponse(
    ScreeningQuestionResponseDto,
    'Screening question activated successfully',
  )
  async activate(
    @UuidParam('screeningQuestionId') screeningQuestionId: string,
  ): Promise<ApiResponseDto<ScreeningQuestionsEntity>> {
    const screeningQuestion =
      await this.screeningQuestionsService.activate(screeningQuestionId);

    return {
      success: true,
      message: 'Screening question activated successfully',
      data: screeningQuestion,
    };
  }

  @Patch(':screeningQuestionId/deactivate')
  @ApiOperation({ summary: 'Deactivate the screening-question' })
  @ApiSuccessResponse(
    ScreeningQuestionResponseDto,
    'Screening question deactivated successfully',
  )
  async deactivate(
    @UuidParam('screeningQuestionId') screeningQuestionId: string,
  ): Promise<ApiResponseDto<ScreeningQuestionsEntity>> {
    const screeningQuestion =
      await this.screeningQuestionsService.deactivate(screeningQuestionId);

    return {
      success: true,
      message: 'Screening question deactivated successfully',
      data: screeningQuestion,
    };
  }

  @Delete(':screeningQuestionId')
  @ApiOperation({ summary: 'Delete screening-question data' })
  @ApiSuccessResponseNoData('Screening question deleted successfully')
  async remove(
    @UuidParam('screeningQuestionId') screeningQuestionId: string,
  ): Promise<ApiResponseDto> {
    await this.screeningQuestionsService.delete(screeningQuestionId);

    return {
      success: true,
      message: 'Screening question deleted successfully',
    };
  }

  @Patch(':screeningQuestionId/restore')
  @ApiOperation({ summary: 'Restore screening-question data' })
  @ApiSuccessResponseNoData('Screening question restored successfully')
  async restore(
    @UuidParam('screeningQuestionId') screeningQuestionId: string,
  ): Promise<ApiResponseDto> {
    await this.screeningQuestionsService.restore(screeningQuestionId);

    return {
      success: true,
      message: 'Screening question restored successfully',
    };
  }
}
