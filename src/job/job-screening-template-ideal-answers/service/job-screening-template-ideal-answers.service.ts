import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { JobScreeningQuestionTemplatesService } from '@/job/job-screening-question-templates/service';
import {
  CreateJobScreeningTemplateIdealAnswerDto,
  FindJobScreeningTemplateIdealAnswerDto,
  UpdateJobScreeningTemplateIdealAnswerDto,
} from '@/job/job-screening-template-ideal-answers/dto';
import { JobScreeningTemplateIdealAnswerRepository } from '@/job/job-screening-template-ideal-answers/repository';
import { JobScreeningTemplateIdealAnswerFindOne } from '@/job/job-screening-template-ideal-answers/types';
import { validateIdealAnswer } from '@/shared/modules/job/job-screening-ideal-answers';

@Injectable()
export class JobScreeningTemplateIdealAnswersService {
  constructor(
    private readonly jobScreeningTemplateIdealAnswerRepository: JobScreeningTemplateIdealAnswerRepository,
    private readonly jobScreeningQuestionTemplatesService: JobScreeningQuestionTemplatesService,
  ) {}

  async findAll(dto: FindJobScreeningTemplateIdealAnswerDto) {
    const [jobScreeningTemplateIdealAnswers, total] =
      await this.jobScreeningTemplateIdealAnswerRepository.findAll(dto);

    return { data: jobScreeningTemplateIdealAnswers, total };
  }

  async findById(jobScreeningTemplateIdealAnswerId: string) {
    const jobScreeningTemplateIdealAnswer =
      await this.jobScreeningTemplateIdealAnswerRepository.findById(
        jobScreeningTemplateIdealAnswerId,
      );

    if (!jobScreeningTemplateIdealAnswer) {
      throw new NotFoundException('Template ideal answer not found');
    }

    return jobScreeningTemplateIdealAnswer;
  }

  async create(dto: CreateJobScreeningTemplateIdealAnswerDto) {
    const questionTemplate =
      await this.jobScreeningQuestionTemplatesService.findById(
        dto.jobScreeningQuestionTemplateId,
      );
    validateIdealAnswer(questionTemplate.questionInputType, dto.idealAnswer);

    await this.checkExistingJobScreeningTemplateIdealAnswer({
      jobScreeningQuestionTemplateId: dto.jobScreeningQuestionTemplateId,
      idealAnswer: dto.idealAnswer,
    });

    return this.jobScreeningTemplateIdealAnswerRepository.create(dto);
  }

  async update(
    jobScreeningTemplateIdealAnswerId: string,
    dto: UpdateJobScreeningTemplateIdealAnswerDto,
  ) {
    const jobScreeningTemplateIdealAnswer = await this.findById(
      jobScreeningTemplateIdealAnswerId,
    );

    if (dto.idealAnswer) {
      await this.checkExistingJobScreeningTemplateIdealAnswer(
        {
          jobScreeningQuestionTemplateId:
            jobScreeningTemplateIdealAnswer.jobScreeningQuestionTemplateId,
          idealAnswer: dto.idealAnswer,
        },
        jobScreeningTemplateIdealAnswerId,
      );
    }

    return this.jobScreeningTemplateIdealAnswerRepository.update(
      jobScreeningTemplateIdealAnswer,
      dto,
    );
  }

  async delete(jobScreeningTemplateIdealAnswerId: string) {
    await this.findById(jobScreeningTemplateIdealAnswerId);
    return this.jobScreeningTemplateIdealAnswerRepository.delete(
      jobScreeningTemplateIdealAnswerId,
    );
  }

  async restore(jobScreeningTemplateIdealAnswerId: string) {
    const jobScreeningTemplateIdealAnswer =
      await this.jobScreeningTemplateIdealAnswerRepository.findById(
        jobScreeningTemplateIdealAnswerId,
        true,
      );

    if (!jobScreeningTemplateIdealAnswer) {
      throw new NotFoundException('Template ideal answer not found');
    }

    // The question template may have been deleted since this answer was.
    await this.checkQuestionTemplate(
      jobScreeningTemplateIdealAnswer.jobScreeningQuestionTemplateId,
    );

    // The unique index only covers rows that are not deleted, so the same
    // answer may have been added again since this one was deleted.
    await this.checkExistingJobScreeningTemplateIdealAnswer(
      {
        jobScreeningQuestionTemplateId:
          jobScreeningTemplateIdealAnswer.jobScreeningQuestionTemplateId,
        idealAnswer: jobScreeningTemplateIdealAnswer.idealAnswer,
      },
      jobScreeningTemplateIdealAnswerId,
    );

    return this.jobScreeningTemplateIdealAnswerRepository.restore(
      jobScreeningTemplateIdealAnswerId,
    );
  }

  // ====== Helper functions ======

  async checkQuestionTemplate(jobScreeningQuestionTemplateId: string) {
    const isExists = await this.jobScreeningQuestionTemplatesService.exists(
      jobScreeningQuestionTemplateId,
    );

    if (!isExists) {
      throw new BadRequestException('Screening question template not found');
    }
    return isExists;
  }

  async checkExistingJobScreeningTemplateIdealAnswer(
    dto: JobScreeningTemplateIdealAnswerFindOne,
    ignoreId?: string,
  ) {
    const existingJobScreeningTemplateIdealAnswer =
      await this.jobScreeningTemplateIdealAnswerRepository.findOne(
        dto,
        ignoreId,
      );

    if (existingJobScreeningTemplateIdealAnswer !== null) {
      throw new ConflictException(
        'This ideal answer is already added to the screening question template',
      );
    }
  }
}
