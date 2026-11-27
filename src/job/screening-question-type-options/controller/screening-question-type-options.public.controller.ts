import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  FindScreeningQuestionTypeOptionPublicDto,
  ScreeningQuestionTypeOptionResponseDto,
} from '@/job/screening-question-type-options/dto';
import { ScreeningQuestionTypeOptionsService } from '@/job/screening-question-type-options/service';
import {
  ApiPaginationResponse,
  ApiSuccessResponse,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { EmployerAuth } from '@/shared/modules/authentication/decorator';

@Controller('screening-question-type-options')
@ApiTags('Screening Question Type Options Public')
@EmployerAuth()
export class ScreeningQuestionTypeOptionsPublicController {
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
    @Query() dto: FindScreeningQuestionTypeOptionPublicDto,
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
}
