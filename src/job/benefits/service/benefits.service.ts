import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateBenefitDto,
  FindBenefitDto,
  UpdateBenefitDto,
} from '@/job/benefits/dto';
import { BenefitRepository } from '@/job/benefits/repository';
import { BenefitFindOne } from '@/job/benefits/types';

@Injectable()
export class BenefitsService {
  constructor(private readonly benefitRepository: BenefitRepository) {}

  async findAll(dto: FindBenefitDto) {
    const [benefits, total] = await this.benefitRepository.findAll(dto);

    return { data: benefits, total };
  }

  async findById(benefitId: string) {
    const benefit = await this.benefitRepository.findById(benefitId);

    if (!benefit) {
      throw new NotFoundException('Benefit not found');
    }

    return benefit;
  }

  async create(dto: CreateBenefitDto) {
    await this.checkExistingBenefit({
      name: dto.name,
    });

    return await this.benefitRepository.create(dto);
  }

  async update(benefitId: string, dto: UpdateBenefitDto) {
    const benefit = await this.findById(benefitId);

    await this.checkExistingBenefit(
      {
        name: dto.name,
      },
      benefit.benefitId,
    );

    return this.benefitRepository.update(benefit, dto);
  }

  async delete(benefitId: string) {
    const benefit = await this.findById(benefitId);
    return this.benefitRepository.delete(benefit);
  }

  async restore(benefitId: string) {
    const benefit = await this.benefitRepository.findById(benefitId, true);

    if (!benefit) {
      throw new NotFoundException('Benefit not found');
    }

    return this.benefitRepository.restore(benefit);
  }

  // ====== Helper functions ======

  async checkExistingBenefit(params: BenefitFindOne, ignoreId?: string) {
    const existingBenefit = await this.benefitRepository.findOne(
      params,
      ignoreId,
    );

    if (existingBenefit !== null) {
      throw new ConflictException(`Benefit with same name already exists`);
    }
  }
}
