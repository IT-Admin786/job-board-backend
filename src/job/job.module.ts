import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ApplicationLanguageEntity } from '@/job/entity/application-languages.entity';
import { JobLanguageEntity } from '@/job/entity/job-languages.entity';
import { JobRecruitmentTimelineEntity } from '@/job/entity/job-recruitment-timelines.entity';
import { JobReferenceEntity } from '@/job/entity/job-references.entity';
import { TypeEntity } from '@/job/entity/types.entity';
import { BenefitsModule } from './benefits/benefits.module';
import { JobCertificationEntity } from './entity/job-certifications.entity';
import { JobApplicationActivitiesModule } from './job-application-activities/job-application-activities.module';
import { JobApplicationAddressesModule } from './job-application-addresses/job-application-addresses.module';
import { JobApplicationNotesModule } from './job-application-notes/job-application-notes.module';
import { JobApplicationQuestionAnswersModule } from './job-application-question-answers/job-application-question-answers.module';
import { JobApplicationsModule } from './job-application/job-applications.module';
import { JobBenefitTemplatesModule } from './job-benefit-templates/job-benefit-templates.module';
import { JobCategoriesModule } from './job-categories/job-categories.module';
import { JobEducationsModule } from './job-educations/job-educations.module';
import { JobEmploymentHistoriesModule } from './job-employment-histories/job-employment-histories.module';
import { JobProfileScreeningQuestionIdealAnswersModule } from './job-profile-screening-question-ideal-answers/job-profile-screening-question-ideal-answers.module';
import { JobProfileScreeningQuestionsModule } from './job-profile-screening-questions/job-profile-screening-questions.module';
import { JobProfileTemplatesModule } from './job-profile-templates/job-profile-templates.module';
import { JobProfilesModule } from './job-profiles/job-profiles.module';
import { JobScreeningIdealAnswersModule } from './job-screening-ideal-answers/job-screening-ideal-answers.module';
import { JobScreeningQuestionOptionsModule } from './job-screening-question-options/job-screening-question-options.module';
import { JobScreeningQuestionsModule } from './job-screening-questions/job-screening-questions.module';
import { JobsModule } from './jobs/jobs.module';
import { ScreeningQuestionOptionsModule } from './screening-question-options/screening-question-options.module';
import { ScreeningQuestionsModule } from './screening-questions/screening-questions.module';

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
    JobApplicationActivitiesModule,
    JobApplicationNotesModule,
    JobApplicationQuestionAnswersModule,
    JobProfilesModule,
    JobProfileTemplatesModule,
    JobBenefitTemplatesModule,
    JobEducationsModule,
    JobEmploymentHistoriesModule,
    JobApplicationAddressesModule,
    ScreeningQuestionsModule,
    JobScreeningQuestionOptionsModule,
    ScreeningQuestionOptionsModule,
    JobScreeningQuestionsModule,
    JobScreeningIdealAnswersModule,
    JobProfileScreeningQuestionsModule,
    JobProfileScreeningQuestionIdealAnswersModule,
  ],
})
export class JobModule {}
