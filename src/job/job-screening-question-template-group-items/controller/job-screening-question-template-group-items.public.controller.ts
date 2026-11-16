import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  FindJobScreeningQuestionTemplateGroupItemDto,
  PublicJobScreeningQuestionTemplateGroupItemResponseDto,
} from '@/job/job-screening-question-template-group-items/dto';
import { JobScreeningQuestionTemplateGroupItemsService } from '@/job/job-screening-question-template-group-items/service';
import {
  ApiPaginationResponse,
  ApiSuccessResponse,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { EmployerAuth } from '@/shared/modules/authentication/decorator';

// Employer-facing and read-only.
@Controller('job-screening-question-template-group-items')
@ApiTags('Job Screening Question Template Group Items Public')
@EmployerAuth()
export class JobScreeningQuestionTemplateGroupItemsPublicController {
  constructor(
    private readonly jobScreeningQuestionTemplateGroupItemsService: JobScreeningQuestionTemplateGroupItemsService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Find screening question template group items based on filters',
  })
  @ApiPaginationResponse(
    PublicJobScreeningQuestionTemplateGroupItemResponseDto,
    'Screening question template group items retrieved',
  )
  async findAll(
    @Query() dto: FindJobScreeningQuestionTemplateGroupItemDto,
  ): Promise<
    ApiPaginationResponseDto<PublicJobScreeningQuestionTemplateGroupItemResponseDto>
  > {
    const { data, total } =
      await this.jobScreeningQuestionTemplateGroupItemsService.findAll(dto);

    return {
      success: true,
      message: 'Screening question template group items retrieved',
      data,
      total,
    };
  }

  @Get(':jobScreeningQuestionTemplateGroupItemId')
  @ApiOperation({
    summary: 'Find screening question template group item by id',
  })
  @ApiSuccessResponse(
    PublicJobScreeningQuestionTemplateGroupItemResponseDto,
    'Screening question template group item retrieved',
  )
  async findOneById(
    @UuidParam('jobScreeningQuestionTemplateGroupItemId')
    jobScreeningQuestionTemplateGroupItemId: string,
  ): Promise<
    ApiResponseDto<PublicJobScreeningQuestionTemplateGroupItemResponseDto>
  > {
    const jobScreeningQuestionTemplateGroupItem =
      await this.jobScreeningQuestionTemplateGroupItemsService.findById(
        jobScreeningQuestionTemplateGroupItemId,
      );

    return {
      success: true,
      message: 'Screening question template group item retrieved',
      data: jobScreeningQuestionTemplateGroupItem,
    };
  }
}
