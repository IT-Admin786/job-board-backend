import { Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';

import { ContactCertificationEntity } from '@/auth/contact-certifications/entity';
import { JobCertificationEntity } from '@/job/entity/job-certifications.entity';
import { NameColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'common', name: 'certification_areas' })
export class CertificationAreaEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'certification_area_id' })
  certificationAreaId: string;

  @NameColumn({ name: 'name', length: 255, unique: true })
  name: string;

  // Relations

  @OneToMany(
    () => JobCertificationEntity,
    (jobCertification) => jobCertification.area,
    {
      nullable: true,
    },
  )
  jobCertifications: JobCertificationEntity[] | null;

  @OneToMany(
    () => ContactCertificationEntity,
    (contactCertification) => contactCertification.area,
    {
      nullable: true,
    },
  )
  contactCertifications: ContactCertificationEntity[] | null;
}
