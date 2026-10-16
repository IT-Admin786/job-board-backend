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

// How long a config value read via findActiveValueByKey is cached in memory
export const SYSTEM_CONFIG_CACHE_TTL_MS = 60_000;

@Injectable()
export class SystemConfigsService {
  private readonly valueCache = new Map<
    string,
    { value: string | null; expiresAt: number }
  >();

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

    const systemConfig = await this.systemConfigRepository.create(dto);
    this.clearValueCache();
    return systemConfig;
  }

  async update(systemConfigId: string, dto: UpdateSystemConfigDto) {
    const systemConfig = await this.findById(systemConfigId);

    await this.checkExistingSystemKey(
      {
        configKey: dto.configKey,
      },
      systemConfig.systemConfigId,
    );

    const updatedSystemConfig = await this.systemConfigRepository.update(
      systemConfig,
      dto,
    );
    this.clearValueCache();
    return updatedSystemConfig;
  }

  async activate(systemConfigId: string) {
    const systemConfig =
      await this.systemConfigRepository.findById(systemConfigId);

    if (!systemConfig) {
      throw new NotFoundException('System config not found');
    }

    const result = await this.systemConfigRepository.activate(systemConfig);
    this.clearValueCache();
    return result;
  }

  async deactivate(systemConfigId: string) {
    const systemConfig =
      await this.systemConfigRepository.findById(systemConfigId);

    if (!systemConfig) {
      throw new NotFoundException('System config not found');
    }

    const result = await this.systemConfigRepository.deactivate(systemConfig);
    this.clearValueCache();
    return result;
  }

  async delete(systemConfigId: string) {
    const systemConfig =
      await this.systemConfigRepository.findById(systemConfigId);

    if (!systemConfig) {
      throw new NotFoundException('System config not found');
    }

    const result = await this.systemConfigRepository.delete(systemConfig);
    this.clearValueCache();
    return result;
  }

  async restore(systemConfigId: string) {
    const systemConfig = await this.systemConfigRepository.findById(
      systemConfigId,
      true,
    );

    if (!systemConfig) {
      throw new NotFoundException('System config not found');
    }

    const result = await this.systemConfigRepository.restore(systemConfig);
    this.clearValueCache();
    return result;
  }

  /**
   * Returns the value of an active (not deactivated / deleted) config, cached
   * in memory for SYSTEM_CONFIG_CACHE_TTL_MS. The cache is cleared on every
   * write made through this service; other instances pick changes up on expiry.
   */
  async findActiveValueByKey(configKey: string): Promise<string | null> {
    const cached = this.valueCache.get(configKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }

    const systemConfig =
      await this.systemConfigRepository.findActiveByKey(configKey);
    const value = systemConfig?.configValue ?? null;

    this.valueCache.set(configKey, {
      value,
      expiresAt: Date.now() + SYSTEM_CONFIG_CACHE_TTL_MS,
    });

    return value;
  }

  clearValueCache() {
    this.valueCache.clear();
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
