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
import { SystemConfigEntity } from '@/common/system-configs/entity';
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
    this.setCachedValue(systemConfig);
    return systemConfig;
  }

  async update(systemConfigId: string, dto: UpdateSystemConfigDto) {
    const systemConfig = await this.findById(systemConfigId);
    const previousConfigKey = systemConfig.configKey;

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
    // The key itself may have been renamed, so drop the entry under the old key
    this.removeCachedValue(previousConfigKey);
    this.setCachedValue(updatedSystemConfig);
    return updatedSystemConfig;
  }

  async activate(systemConfigId: string) {
    const systemConfig =
      await this.systemConfigRepository.findById(systemConfigId);

    if (!systemConfig) {
      throw new NotFoundException('System config not found');
    }

    const result = await this.systemConfigRepository.activate(systemConfig);
    this.setCachedValue(result);
    return result;
  }

  async deactivate(systemConfigId: string) {
    const systemConfig =
      await this.systemConfigRepository.findById(systemConfigId);

    if (!systemConfig) {
      throw new NotFoundException('System config not found');
    }

    const result = await this.systemConfigRepository.deactivate(systemConfig);
    this.removeCachedValue(systemConfig.configKey);
    return result;
  }

  async delete(systemConfigId: string) {
    const systemConfig =
      await this.systemConfigRepository.findById(systemConfigId);

    if (!systemConfig) {
      throw new NotFoundException('System config not found');
    }

    const result = await this.systemConfigRepository.delete(systemConfig);
    this.removeCachedValue(systemConfig.configKey);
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
    this.setCachedValue(result);
    return result;
  }

  /**
   * Returns the value of an active (not deactivated / deleted) config, cached
   * in memory for SYSTEM_CONFIG_CACHE_TTL_MS. Writes made through this service
   * update or remove only the affected key; other instances pick changes up on expiry.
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

  // Caches the config's value if it is active, otherwise drops its entry
  setCachedValue(systemConfig: SystemConfigEntity) {
    if (systemConfig.deactivatedAt || systemConfig.deletedAt) {
      this.removeCachedValue(systemConfig.configKey);
      return;
    }

    this.valueCache.set(systemConfig.configKey, {
      value: systemConfig.configValue,
      expiresAt: Date.now() + SYSTEM_CONFIG_CACHE_TTL_MS,
    });
  }

  removeCachedValue(configKey: string) {
    this.valueCache.delete(configKey);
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
