import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  CreateJobApplicationQuestionAnswerDto,
  CreateManyJobApplicationQuestionAnswersDto,
  PublicJobApplicationQuestionAnswerResponseDto,
} from '@/job/job-application-question-answers/dto';
import { JobApplicationQuestionAnswersService } from '@/job/job-application-question-answers/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';

// Applicant-facing. Unauthenticated, like the job application endpoints.
@Controller('job-application-question-answers')
@ApiTags('Job Application Question Answers Public')
export class JobApplicationQuestionAnswersPublicController {
  constructor(
    private readonly jobApplicationQuestionAnswersService: JobApplicationQuestionAnswersService,
  ) {}

  @Post()
  @ApiOperation({
    summary: 'Answer a screening question on a job application',
  })
  @ApiCreatedSuccessResponse(
    PublicJobApplicationQuestionAnswerResponseDto,
    'Screening answer saved',
  )
  async create(
    @Body() dto: CreateJobApplicationQuestionAnswerDto,
  ): Promise<ApiResponseDto<PublicJobApplicationQuestionAnswerResponseDto>> {
    const {
      jobApplicationQuestionAnswerId,
      jobApplicationId,
      jobScreeningQuestionId,
      answerLabel,
      answerValue,
    } = await this.jobApplicationQuestionAnswersService.create(dto);

    // isIdeal is left out so the applicant can't work out the ideal answers.
    return {
      success: true,
      message: 'Screening answer saved',
      data: {
        jobApplicationQuestionAnswerId,
        jobApplicationId,
        jobScreeningQuestionId,
        answerLabel,
        answerValue,
      },
    };
  }

  @Post('bulk')
  @ApiOperation({
    summary: 'Answer screening questions on a job application in bulk',
  })
  @ApiPaginationResponse(
    PublicJobApplicationQuestionAnswerResponseDto,
    'Screening answers saved',
  )
  async createMany(
    @Body() dto: CreateManyJobApplicationQuestionAnswersDto,
  ): Promise<
    ApiPaginationResponseDto<PublicJobApplicationQuestionAnswerResponseDto>
  > {
    const jobApplicationQuestionAnswers =
      await this.jobApplicationQuestionAnswersService.createMany(dto);

    // isIdeal is left out so the applicant can't work out the ideal answers.
    return {
      success: true,
      message: 'Screening answers saved',
      data: jobApplicationQuestionAnswers.map(
        ({
          jobApplicationQuestionAnswerId,
          jobApplicationId,
          jobScreeningQuestionId,
          answerLabel,
          answerValue,
        }) => ({
          jobApplicationQuestionAnswerId,
          jobApplicationId,
          jobScreeningQuestionId,
          answerLabel,
          answerValue,
        }),
      ),
      total: jobApplicationQuestionAnswers.length,
    };
  }
}
