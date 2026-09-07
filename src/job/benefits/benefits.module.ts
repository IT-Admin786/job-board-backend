import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { BenefitsController } from '@/job/benefits/controller';
import { BenefitEntity } from '@/job/benefits/entity';
import { BenefitRepository } from '@/job/benefits/repository';
import { BenefitsService } from '@/job/benefits/service';

@Module({
  imports: [TypeOrmModule.forFeature([BenefitEntity], 'postgres')],
  controllers: [BenefitsController],
  providers: [BenefitsService, BenefitRepository],
  exports: [BenefitsService],
})
export class BenefitsModule {}
