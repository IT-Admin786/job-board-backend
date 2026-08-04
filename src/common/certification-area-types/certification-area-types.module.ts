import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CertificationAreaTypesController } from '@/common/certification-area-types/controller';
import { CertificationAreaTypeEntity } from '@/common/certification-area-types/entity';
import { CertificationAreaTypeRepository } from '@/common/certification-area-types/repository';
import { CertificationAreaTypesService } from '@/common/certification-area-types/service';

@Module({
  imports: [
    TypeOrmModule.forFeature([CertificationAreaTypeEntity], 'postgres'),
  ],
  controllers: [CertificationAreaTypesController],
  providers: [CertificationAreaTypesService, CertificationAreaTypeRepository],
  exports: [CertificationAreaTypesService],
})
export class CertificationAreaTypesModule {}
