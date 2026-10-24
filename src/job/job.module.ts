import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ApplicationLanguageEntity } from '@/job/entity/application-languages.entity';
import { JobLanguageEntity } from '@/job/entity/job-languages.entity';
import { JobRecruitmentTimelineEntity } from '@/job/entity/job-recruitment-timelines.entity';
import { JobReferenceEntity } from '@/job/entity/job-references.entity';
import { TypeEntity } from '@/job/entity/types.entity';
import { BenefitsModule } from './benefits/benefits.module';
import { JobCertificationEntity } from './entity/job-certifications.entity';
import { JobApplicationAddressesModule } from './job-application-addresses/job-application-addresses.module';
import { JobApplicationsModule } from './job-application/job-applications.module';
import { JobBenefitTemplatesModule } from './job-benefit-templates/job-benefit-templates.module';
import { JobCategoriesModule } from './job-categories/job-categories.module';
import { JobEducationsModule } from './job-educations/job-educations.module';
import { JobEmploymentHistoriesModule } from './job-employment-histories/job-employment-histories.module';
import { JobProfileTemplatesModule } from './job-profile-templates/job-profile-templates.module';
import { JobProfilesModule } from './job-profiles/job-profiles.module';
import { JobScreeningIdealAnswersModule } from './job-screening-ideal-answers/job-screening-ideal-answers.module';
import { JobScreeningQuestionCustomOptionsModule } from './job-screening-question-custom-options/job-screening-question-custom-options.module';
import { JobScreeningQuestionOptionsModule } from './job-screening-question-options/job-screening-question-options.module';
import { JobScreeningQuestionTypeOptionsModule } from './job-screening-question-type-options/job-screening-question-type-options.module';
import { JobScreeningQuestionTypesModule } from './job-screening-question-types/job-screening-question-types.module';
import { JobScreeningQuestionsModule } from './job-screening-questions/job-screening-questions.module';
import { JobsModule } from './jobs/jobs.module';

@Module({
  imports: [
    TypeOrmModule.forFeature(
      [
        JobLanguageEntity,
        TypeEntity,
        JobRecruitmentTimelineEntity,
        ApplicationLanguageEntity,
        JobReferenceEntity,
        JobCertificationEntity,
      ],
      'postgres',
    ),
    BenefitsModule,
    JobsModule,
    JobCategoriesModule,
    JobApplicationsModule,
    JobProfilesModule,
    JobProfileTemplatesModule,
    JobBenefitTemplatesModule,
    JobEducationsModule,
    JobEmploymentHistoriesModule,
    JobApplicationAddressesModule,
    JobScreeningQuestionTypesModule,
    JobScreeningQuestionOptionsModule,
    JobScreeningQuestionTypeOptionsModule,
    JobScreeningQuestionsModule,
    JobScreeningQuestionCustomOptionsModule,
    JobScreeningIdealAnswersModule,
  ],
})
export class JobModule {}
