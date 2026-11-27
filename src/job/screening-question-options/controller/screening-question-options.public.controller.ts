import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  FindScreeningQuestionOptionDto,
  ScreeningQuestionOptionResponseDto,
} from '@/job/screening-question-options/dto';
import { ScreeningQuestionOptionsService } from '@/job/screening-question-options/service';
import {
  ApiPaginationResponse,
  ApiSuccessResponse,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { EmployerAuth } from '@/shared/modules/authentication/decorator';

@Controller('screening-question-options')
@ApiTags('Screening Question Options Public')
@EmployerAuth()
export class ScreeningQuestionOptionsPublicController {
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
}
