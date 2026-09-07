import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import type {
  CreateMasterDto,
  FindMasterDto,
  UpdateMasterDto,
} from '@/common/masters/dto';
import { MasterRepository } from '@/common/masters/repository';
import { MasterFindOne } from '@/common/masters/types';

@Injectable()
export class MastersService {
  constructor(private readonly masterRepository: MasterRepository) {}

  async findAll(dto: FindMasterDto) {
    const [masters, total] = await this.masterRepository.findAll(dto);

    return { data: masters, total };
  }

  async findOneById(masterId: string) {
    const master = await this.masterRepository.findOneById(masterId);

    if (!master) {
      throw new NotFoundException('Master not found');
    }

    return master;
  }

  async create(dto: CreateMasterDto) {
    await this.checkExistingMaster({ name: dto.name });

    return await this.masterRepository.create(dto);
  }

  async update(masterId: string, dto: UpdateMasterDto) {
    const master = await this.findOneById(masterId);

    await this.checkExistingMaster({ name: dto.name }, master.masterId);

    return this.masterRepository.update(master, dto);
  }

  async activate(masterId: string) {
    const master = await this.findOneById(masterId);
    return this.masterRepository.activate(master);
  }

  async deactivate(masterId: string) {
    const master = await this.findOneById(masterId);
    return this.masterRepository.deactivate(master);
  }

  async remove(masterId: string) {
    const master = await this.findOneById(masterId);
    return this.masterRepository.remove(master);
  }

  async restore(masterId: string) {
    const master = await this.masterRepository.findOneById(masterId, true);

    if (!master) {
      throw new NotFoundException('Master not found');
    }

    return this.masterRepository.restore(master);
  }

  // ====== Helper functions ======

  async checkExistingMaster(params: MasterFindOne, ignoreId?: string) {
    const existingMaster = await this.masterRepository.findOne(
      params,
      ignoreId,
    );

    if (existingMaster !== null) {
      throw new ConflictException(`Master with same name already exists`);
    }
  }
}
