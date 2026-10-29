import { StringColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity/base.entity';

export class BaseOptionEntity extends BaseEntity {
  @StringColumn({ name: 'value' })
  value: string;

  @StringColumn({ name: 'label' })
  label: string;
}
