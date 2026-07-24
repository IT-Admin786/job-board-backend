import { Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';

import { BaseEntity } from '@/shared/entity';
import { NameColumn } from '@/shared/decorators';
import { JobCertificationEntity } from '@/job/entity/job-certifications.entity';

@Entity({ schema: 'common', name: 'certification_area_types' })
export class CertificationAreaTypeEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'certification_area_type_id' })
  certificationAreaTypeId: string;

  @NameColumn({ name: 'name', length: 255 })
  name: string;

  // Relations

  @OneToMany(
    () => JobCertificationEntity,
    (jobCertification) => jobCertification.areaType,
    {
      nullable: true,
    },
  )
  jobCertifications: JobCertificationEntity[] | null;
}
