import { Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';

import { ContactCertificationEntity } from '@/auth/contact-certifications/entity';
import { JobCertificationEntity } from '@/job/entity/job-certifications.entity';
import { NameColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'common', name: 'certification_area_types' })
export class CertificationAreaTypeEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'certification_area_type_id' })
  certificationAreaTypeId: string;

  @NameColumn({ name: 'name', length: 255, unique: true })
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

  @OneToMany(
    () => ContactCertificationEntity,
    (contactCertification) => contactCertification.areaType,
    {
      nullable: true,
    },
  )
  contactCertifications: ContactCertificationEntity[] | null;
}
