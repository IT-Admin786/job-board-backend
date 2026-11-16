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
  CreateJobScreeningQuestionTemplateGroupItemDto,
  FindJobScreeningQuestionTemplateGroupItemDto,
  JobScreeningQuestionTemplateGroupItemResponseDto,
  UpdateJobScreeningQuestionTemplateGroupItemDto,
} from '@/job/job-screening-question-template-group-items/dto';
import { JobScreeningQuestionTemplateGroupItemsService } from '@/job/job-screening-question-template-group-items/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/job-screening-question-template-group-items')
@ApiTags('Job Screening Question Template Group Items Admin')
@StaffAuth()
export class JobScreeningQuestionTemplateGroupItemsAdminController {
  constructor(
    private readonly jobScreeningQuestionTemplateGroupItemsService: JobScreeningQuestionTemplateGroupItemsService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Find screening question template group items based on filters',
  })
  @ApiPaginationResponse(
    JobScreeningQuestionTemplateGroupItemResponseDto,
    'Screening question template group items retrieved',
  )
  async findAll(
    @Query() dto: FindJobScreeningQuestionTemplateGroupItemDto,
  ): Promise<
    ApiPaginationResponseDto<JobScreeningQuestionTemplateGroupItemResponseDto>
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
    JobScreeningQuestionTemplateGroupItemResponseDto,
    'Screening question template group item retrieved',
  )
  async findOneById(
    @UuidParam('jobScreeningQuestionTemplateGroupItemId')
    jobScreeningQuestionTemplateGroupItemId: string,
  ): Promise<ApiResponseDto<JobScreeningQuestionTemplateGroupItemResponseDto>> {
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

  @Post()
  @ApiOperation({ summary: 'Add a screening question template to a group' })
  @ApiCreatedSuccessResponse(
    JobScreeningQuestionTemplateGroupItemResponseDto,
    'Screening question template group item created',
  )
  async create(
    @Body() dto: CreateJobScreeningQuestionTemplateGroupItemDto,
  ): Promise<ApiResponseDto<JobScreeningQuestionTemplateGroupItemResponseDto>> {
    const jobScreeningQuestionTemplateGroupItem =
      await this.jobScreeningQuestionTemplateGroupItemsService.create(dto);

    return {
      success: true,
      message: 'Screening question template group item created',
      data: jobScreeningQuestionTemplateGroupItem,
    };
  }

  @Put(':jobScreeningQuestionTemplateGroupItemId')
  @ApiOperation({ summary: 'Update screening question template group item' })
  @ApiSuccessResponse(
    JobScreeningQuestionTemplateGroupItemResponseDto,
    'Screening question template group item updated',
  )
  async update(
    @UuidParam('jobScreeningQuestionTemplateGroupItemId')
    jobScreeningQuestionTemplateGroupItemId: string,
    @Body() dto: UpdateJobScreeningQuestionTemplateGroupItemDto,
  ): Promise<ApiResponseDto<JobScreeningQuestionTemplateGroupItemResponseDto>> {
    const jobScreeningQuestionTemplateGroupItem =
      await this.jobScreeningQuestionTemplateGroupItemsService.update(
        jobScreeningQuestionTemplateGroupItemId,
        dto,
      );

    return {
      success: true,
      message: 'Screening question template group item updated',
      data: jobScreeningQuestionTemplateGroupItem,
    };
  }

  @Delete(':jobScreeningQuestionTemplateGroupItemId')
  @ApiOperation({
    summary: 'Remove a screening question template from a group',
  })
  @ApiSuccessResponseNoData('Screening question template group item deleted')
  async remove(
    @UuidParam('jobScreeningQuestionTemplateGroupItemId')
    jobScreeningQuestionTemplateGroupItemId: string,
  ): Promise<ApiResponseDto> {
    await this.jobScreeningQuestionTemplateGroupItemsService.delete(
      jobScreeningQuestionTemplateGroupItemId,
    );

    return {
      success: true,
      message: 'Screening question template group item deleted',
    };
  }

  @Patch(':jobScreeningQuestionTemplateGroupItemId/restore')
  @ApiOperation({ summary: 'Restore screening question template group item' })
  @ApiSuccessResponseNoData('Screening question template group item restored')
  async restore(
    @UuidParam('jobScreeningQuestionTemplateGroupItemId')
    jobScreeningQuestionTemplateGroupItemId: string,
  ): Promise<ApiResponseDto> {
    await this.jobScreeningQuestionTemplateGroupItemsService.restore(
      jobScreeningQuestionTemplateGroupItemId,
    );

    return {
      success: true,
      message: 'Screening question template group item restored',
    };
  }
}
