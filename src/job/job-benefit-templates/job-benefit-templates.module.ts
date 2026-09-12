import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JobBenefitTemplatesController } from './controller';
import { JobBenefitTemplateEntity } from './entity';
import { JobBenefitTemplateRepository } from './repository';
import { JobBenefitTemplatesService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([JobBenefitTemplateEntity], 'postgres')],
  controllers: [JobBenefitTemplatesController],
  providers: [JobBenefitTemplatesService, JobBenefitTemplateRepository],
  exports: [JobBenefitTemplatesService],
})
export class JobBenefitTemplatesModule {}
