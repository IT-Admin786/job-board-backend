import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateSystemConfigDto,
  FindSystemConfigDto,
  UpdateSystemConfigDto,
} from '@/common/system-configs/dto';
import { SystemConfigRepository } from '@/common/system-configs/repository';
import { SystemConfigFindOne } from '@/common/system-configs/types';

@Injectable()
export class SystemConfigsService {
  constructor(
    private readonly systemConfigRepository: SystemConfigRepository,
  ) {}

  async findAll(dto: FindSystemConfigDto) {
    const [systemConfigs, total] =
      await this.systemConfigRepository.findAll(dto);

    return { data: systemConfigs, total };
  }

  async findAllPublic() {
    const [systemConfigs, total] =
      await this.systemConfigRepository.findAllPublic();
    return { data: systemConfigs, total };
  }

  async findById(systemConfigId: string) {
    const systemConfig =
      await this.systemConfigRepository.findById(systemConfigId);

    if (!systemConfig) {
      throw new NotFoundException('System config not found');
    }

    return systemConfig;
  }

  async create(dto: CreateSystemConfigDto) {
    await this.checkExistingSystemKey({
      configKey: dto.configKey,
    });

    return await this.systemConfigRepository.create(dto);
  }

  async update(systemConfigId: string, dto: UpdateSystemConfigDto) {
    const systemConfig = await this.findById(systemConfigId);

    await this.checkExistingSystemKey(
      {
        configKey: dto.configKey,
      },
      systemConfig.systemConfigId,
    );

    return this.systemConfigRepository.update(systemConfig, dto);
  }

  async activate(systemConfigId: string) {
    const systemConfig =
      await this.systemConfigRepository.findById(systemConfigId);

    if (!systemConfig) {
      throw new NotFoundException('System config not found');
    }

    return this.systemConfigRepository.activate(systemConfig);
  }

  async deactivate(systemConfigId: string) {
    const systemConfig =
      await this.systemConfigRepository.findById(systemConfigId);

    if (!systemConfig) {
      throw new NotFoundException('System config not found');
    }

    return this.systemConfigRepository.deactivate(systemConfig);
  }

  async delete(systemConfigId: string) {
    const systemConfig =
      await this.systemConfigRepository.findById(systemConfigId);

    if (!systemConfig) {
      throw new NotFoundException('System config not found');
    }

    return this.systemConfigRepository.delete(systemConfig);
  }

  async restore(systemConfigId: string) {
    const systemConfig = await this.systemConfigRepository.findById(
      systemConfigId,
      true,
    );

    if (!systemConfig) {
      throw new NotFoundException('System config not found');
    }

    return this.systemConfigRepository.restore(systemConfig);
  }

  // ====== Helper functions ======

  async checkExistingSystemKey(params: SystemConfigFindOne, ignoreId?: string) {
    const existingSystemConfig = await this.systemConfigRepository.findOne(
      params,
      ignoreId,
    );

    if (existingSystemConfig !== null) {
      throw new ConflictException(
        `System config with same name already exists`,
      );
    }
  }
}
