import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateStateDto,
  FindStateDto,
  UpdateStateDto,
} from '@/common/states/dto';
import { StateRepository } from '@/common/states/repository';
import { StateFindOne } from '@/common/states/types';

@Injectable()
export class StatesService {
  constructor(private readonly stateRepository: StateRepository) {}

  async findAll(dto: FindStateDto) {
    const [states, total] = await this.stateRepository.findAll(dto);

    return { data: states, total };
  }

  async findById(stateId: number) {
    const state = await this.stateRepository.findById(stateId);

    if (!state) {
      throw new NotFoundException('State not found');
    }

    return state;
  }

  async create(dto: CreateStateDto) {
    await this.checkExistingState({
      name: dto.name,
      code: dto.code,
    });

    let deactivatedAt: Date | null = null;

    if (dto.deactivated !== undefined) {
      if (dto.deactivated) {
        deactivatedAt = new Date();
      } else {
        deactivatedAt = null;
      }
    }

    return await this.stateRepository.create({ ...dto, deactivatedAt });
  }

  async update(stateId: number, dto: UpdateStateDto) {
    const state = await this.findById(stateId);

    await this.checkExistingState(
      {
        name: dto.name,
        code: dto.code,
      },
      state.stateId,
    );

    let deactivatedAt: Date | null = null;

    if (dto.deactivated !== undefined) {
      if (dto.deactivated) {
        deactivatedAt = new Date();
      } else {
        deactivatedAt = null;
      }
    }

    return this.stateRepository.update(state, { ...dto, deactivatedAt });
  }

  async activate(stateId: number) {
    const state = await this.findById(stateId);
    return this.stateRepository.activate(state);
  }

  async deactivate(stateId: number) {
    const state = await this.findById(stateId);
    return this.stateRepository.deactivate(state);
  }

  async delete(stateId: number) {
    const state = await this.findById(stateId);
    return this.stateRepository.delete(state);
  }

  async restore(stateId: number) {
    const state = await this.stateRepository.findById(stateId, true);

    if (!state) {
      throw new NotFoundException('State not found');
    }

    return this.stateRepository.restore(state);
  }

  // ===== Helper functions ======

  async checkExistingState(params: StateFindOne, ignoreId?: number) {
    const existingState = await this.stateRepository.findOne(params, ignoreId);

    if (existingState !== null) {
      throw new ConflictException(
        `State with same name, or code already exists`,
      );
    }
  }
}
