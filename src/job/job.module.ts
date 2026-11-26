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
import { JobProfileTemplatesModule } from './job-profile-templates/job-profile-templates.module';
import { JobProfilesModule } from './job-profiles/job-profiles.module';
import { JobScreeningIdealAnswersModule } from './job-screening-ideal-answers/job-screening-ideal-answers.module';
import { JobScreeningQuestionOptionTemplatesModule } from './job-screening-question-option-templates/job-screening-question-option-templates.module';
import { JobScreeningQuestionOptionsModule } from './job-screening-question-options/job-screening-question-options.module';
import { JobScreeningQuestionTemplateGroupItemsModule } from './job-screening-question-template-group-items/job-screening-question-template-group-items.module';
import { JobScreeningQuestionTemplateGroupsModule } from './job-screening-question-template-groups/job-screening-question-template-groups.module';
import { JobScreeningQuestionTemplatesModule } from './job-screening-question-templates/job-screening-question-templates.module';
import { JobScreeningQuestionTypeOptionsModule } from './job-screening-question-type-options/job-screening-question-type-options.module';
import { JobScreeningQuestionTypesModule } from './job-screening-question-types/job-screening-question-types.module';
import { JobScreeningQuestionsModule } from './job-screening-questions/job-screening-questions.module';
import { JobScreeningTemplateIdealAnswersModule } from './job-screening-template-ideal-answers/job-screening-template-ideal-answers.module';
import { JobsModule } from './jobs/jobs.module';
import { ScreeningQuestionCategoriesModule } from './screening-question-categories/screening-question-categories.module';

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
    JobScreeningQuestionTypesModule,
    JobScreeningQuestionOptionsModule,
    JobScreeningQuestionTypeOptionsModule,
    JobScreeningQuestionsModule,
    JobScreeningIdealAnswersModule,
    JobScreeningQuestionTemplatesModule,
    JobScreeningQuestionTemplateGroupsModule,
    JobScreeningQuestionTemplateGroupItemsModule,
    JobScreeningQuestionOptionTemplatesModule,
    JobScreeningTemplateIdealAnswersModule,
    ScreeningQuestionCategoriesModule,
  ],
})
export class JobModule {}
