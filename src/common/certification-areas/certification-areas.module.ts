import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CertificationAreasController } from '@/common/certification-areas/controller';
import { CertificationAreaEntity } from '@/common/certification-areas/entity';
import { CertificationAreaRepository } from '@/common/certification-areas/repository';
import { CertificationAreasService } from '@/common/certification-areas/service';

@Module({
  imports: [TypeOrmModule.forFeature([CertificationAreaEntity], 'postgres')],
  controllers: [CertificationAreasController],
  providers: [CertificationAreasService, CertificationAreaRepository],
  exports: [CertificationAreasService],
})
export class CertificationAreasModule {}
