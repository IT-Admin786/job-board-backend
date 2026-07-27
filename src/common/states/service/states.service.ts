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
    const existingState = await this.stateRepository.findOne({
      name: dto.name,
      code: dto.code,
    });

    if (existingState !== null) {
      throw new ConflictException(
        `State with same name, or code already exists`,
      );
    }

    return await this.stateRepository.create(dto);
  }

  async update(stateId: number, dto: UpdateStateDto) {
    const state = await this.stateRepository.findById(stateId);

    if (!state) {
      throw new NotFoundException('State not found');
    }

    return this.stateRepository.update(state, dto);
  }

  async activate(stateId: number) {
    const state = await this.stateRepository.findById(stateId);

    if (!state) {
      throw new NotFoundException('State not found');
    }

    return this.stateRepository.activate(state);
  }

  async deactivate(stateId: number) {
    const state = await this.stateRepository.findById(stateId);

    if (!state) {
      throw new NotFoundException('State not found');
    }

    return this.stateRepository.deactivate(state);
  }

  async delete(stateId: number) {
    const state = await this.stateRepository.findById(stateId);

    if (!state) {
      throw new NotFoundException('State not found');
    }

    return this.stateRepository.delete(state);
  }

  async restore(stateId: number) {
    const state = await this.stateRepository.findById(stateId, true);

    if (!state) {
      throw new NotFoundException('State not found');
    }

    return this.stateRepository.restore(state);
  }
}
