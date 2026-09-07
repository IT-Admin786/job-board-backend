import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateCertificationAreaTypeDto,
  FindCertificationAreaTypeDto,
  UpdateCertificationAreaTypeDto,
} from '@/common/certification-area-types/dto';
import { CertificationAreaTypeRepository } from '@/common/certification-area-types/repository';
import { CertificationAreaTypeFindOne } from '@/common/certification-area-types/types';

@Injectable()
export class CertificationAreaTypesService {
  constructor(
    private readonly certificationAreaTypeRepository: CertificationAreaTypeRepository,
  ) {}

  async findAll(dto: FindCertificationAreaTypeDto) {
    const [certificationAreaTypes, total] =
      await this.certificationAreaTypeRepository.findAll(dto);

    return { data: certificationAreaTypes, total };
  }

  async findById(certificationAreaTypeId: string) {
    const certificationAreaType =
      await this.certificationAreaTypeRepository.findById(
        certificationAreaTypeId,
      );

    if (!certificationAreaType) {
      throw new NotFoundException('Certification area type not found');
    }

    return certificationAreaType;
  }

  async create(dto: CreateCertificationAreaTypeDto) {
    await this.checkExistingCertificationAreaType({
      name: dto.name,
    });

    return await this.certificationAreaTypeRepository.create(dto);
  }

  async update(
    certificationAreaTypeId: string,
    dto: UpdateCertificationAreaTypeDto,
  ) {
    const certificationAreaType = await this.findById(certificationAreaTypeId);

    await this.checkExistingCertificationAreaType(
      {
        name: dto.name,
      },
      certificationAreaType.certificationAreaTypeId,
    );

    return this.certificationAreaTypeRepository.update(
      certificationAreaType,
      dto,
    );
  }

  async delete(certificationAreaTypeId: string) {
    const certificationAreaType = await this.findById(certificationAreaTypeId);
    return this.certificationAreaTypeRepository.delete(certificationAreaType);
  }

  async restore(certificationAreaTypeId: string) {
    const certificationAreaType =
      await this.certificationAreaTypeRepository.findById(
        certificationAreaTypeId,
        true,
      );

    if (!certificationAreaType) {
      throw new NotFoundException('Certification area type not found');
    }

    return this.certificationAreaTypeRepository.restore(certificationAreaType);
  }

  // ====== Helper functions ======

  async checkExistingCertificationAreaType(
    params: CertificationAreaTypeFindOne,
    ignoreId?: string,
  ) {
    const existingCertificationAreaType =
      await this.certificationAreaTypeRepository.findOne(params, ignoreId);

    if (existingCertificationAreaType !== null) {
      throw new ConflictException(
        `Certification area type with same name already exists`,
      );
    }
  }
}
