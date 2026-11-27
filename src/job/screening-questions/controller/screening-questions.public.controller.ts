import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  FindScreeningQuestionPublicDto,
  ScreeningQuestionResponseDto,
} from '@/job/screening-questions/dto';
import { ScreeningQuestionsEntity } from '@/job/screening-questions/entity';
import { ScreeningQuestionsService } from '@/job/screening-questions/service';
import {
  ApiPaginationResponse,
  ApiSuccessResponse,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { EmployerAuth } from '@/shared/modules/authentication/decorator';

@Controller('screening-questions')
@ApiTags('Screening Questions Public')
@EmployerAuth()
export class ScreeningQuestionsPublicController {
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
    @Query() dto: FindScreeningQuestionPublicDto,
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
}
