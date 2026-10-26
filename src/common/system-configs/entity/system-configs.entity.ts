import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

import { BaseEntity } from '@/shared/entity';
import { InputTypesEnum } from '@/shared/types';

@Entity({ schema: 'common', name: 'system_configs' })
export class SystemConfigEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'system_config_id' })
  systemConfigId: string;

  @Column({ name: 'config_key', type: 'varchar', length: 255, unique: true })
  configKey: string;

  @Column({ name: 'config_value', type: 'varchar', length: 255 })
  configValue: string;

  @Column({
    name: 'input_type',
    type: 'enum',
    enum: InputTypesEnum,
    default: InputTypesEnum.STRING,
  })
  inputType: InputTypesEnum;

  @Column({ name: 'description', type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'is_system_defined', type: 'boolean', default: false })
  isSystemDefined: boolean;

  @Column({ name: 'deactivated_at', type: 'timestamp', nullable: true })
  deactivatedAt: Date | null;
}
