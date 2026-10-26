import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateCertificationAreaDto,
  FindCertificationAreaDto,
  UpdateCertificationAreaDto,
} from '@/common/certification-areas/dto';
import { CertificationAreaRepository } from '@/common/certification-areas/repository';
import { CertificationAreaFindOne } from '@/common/certification-areas/types';

@Injectable()
export class CertificationAreasService {
  constructor(
    private readonly certificationAreaRepository: CertificationAreaRepository,
  ) {}

  async findAll(dto: FindCertificationAreaDto) {
    const [certificationAreas, total] =
      await this.certificationAreaRepository.findAll(dto);

    return { data: certificationAreas, total };
  }

  async findById(certificationAreaId: string) {
    const certificationArea =
      await this.certificationAreaRepository.findById(certificationAreaId);

    if (!certificationArea) {
      throw new NotFoundException('Certification area not found');
    }

    return certificationArea;
  }

  async findByIds(certificationAreaIds: string[]) {
    if (certificationAreaIds.length === 0) return [];

    const certificationAreas =
      await this.certificationAreaRepository.findByIds(certificationAreaIds);

    if (certificationAreas.length !== certificationAreaIds.length) {
      throw new NotFoundException('Some certification areas were not found');
    }

    return certificationAreas;
  }

  async create(dto: CreateCertificationAreaDto) {
    await this.checkExistingCertificationArea({
      name: dto.name,
    });

    return await this.certificationAreaRepository.create(dto);
  }

  async update(certificationAreaId: string, dto: UpdateCertificationAreaDto) {
    const certificationArea = await this.findById(certificationAreaId);

    await this.checkExistingCertificationArea(
      {
        name: dto.name,
      },
      certificationArea.certificationAreaId,
    );

    return this.certificationAreaRepository.update(certificationArea, dto);
  }

  async delete(certificationAreaId: string) {
    const certificationArea = await this.findById(certificationAreaId);
    return this.certificationAreaRepository.delete(certificationArea);
  }

  async restore(certificationAreaId: string) {
    const certificationArea = await this.certificationAreaRepository.findById(
      certificationAreaId,
      true,
    );

    if (!certificationArea) {
      throw new NotFoundException('Certification area not found');
    }

    return this.certificationAreaRepository.restore(certificationArea);
  }

  // ====== Helper functions ======

  async checkExistingCertificationArea(
    params: CertificationAreaFindOne,
    ignoreId?: string,
  ) {
    const existingCertificationArea =
      await this.certificationAreaRepository.findOne(params, ignoreId);

    if (existingCertificationArea !== null) {
      throw new ConflictException(
        `Certification area with same name already exists`,
      );
    }
  }
}
