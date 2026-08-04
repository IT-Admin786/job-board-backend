import { Column } from 'typeorm';

import { BaseEntity } from '@/shared/entity/base.entity';
import { NameColumn } from '@/shared/decorators';
import { CertificationStateEnum } from '@/shared/types';

export class BaseCertificationEntity extends BaseEntity {
  @NameColumn({ name: 'certification_area', length: 255 })
  certificationArea: string;

  @Column({ name: 'certification_area_id', type: 'uuid' })
  certificationAreaId: string;

  @NameColumn({ name: 'certification_area_type', length: 255 })
  certificationAreaType: string;

  @Column({ name: 'certification_area_type_id', type: 'uuid' })
  certificationAreaTypeId: string;

  @Column({ name: 'grade_level', type: 'varchar', length: 255 })
  gradeLevel: string;

  @Column({ name: 'expiration_date', type: 'date' })
  expirationDate: Date;

  @Column({
    name: 'certification_state',
    type: 'enum',
    enum: CertificationStateEnum,
    default: CertificationStateEnum.COMPLETED,
  })
  certificationState: CertificationStateEnum;
}
