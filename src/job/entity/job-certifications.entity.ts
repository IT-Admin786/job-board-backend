import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { CertificationAreaTypeEntity } from '@/common/certification-area-types/entity';
import { CertificationAreaEntity } from '@/common/certification-areas/entity';
import { JobApplicationEntity } from '@/job/job-application/entity';
import { BaseCertificationEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'job_certifications' })
export class JobCertificationEntity extends BaseCertificationEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'job_certification_id' })
  jobCertificationId: string;

  @Column({ name: 'job_application_id', type: 'uuid' })
  jobApplicationId: string;

  @Column({ name: 'certification_area_type_id', type: 'uuid', nullable: true })
  certificationAreaTypeId: string | null;

  // Relations

  @ManyToOne(
    () => JobApplicationEntity,
    (application) => application.certifications,
    {
      nullable: false,
      onDelete: 'CASCADE',
      orphanedRowAction: 'delete',
    },
  )
  @JoinColumn({ name: 'job_application_id' })
  jobApplication: JobApplicationEntity;

  @ManyToOne(() => CertificationAreaEntity, (area) => area.jobCertifications, {
    nullable: false,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'certification_area_id' })
  area: CertificationAreaEntity;

  @ManyToOne(
    () => CertificationAreaTypeEntity,
    (areaType) => areaType.jobCertifications,
    {
      onDelete: 'SET NULL',
    },
  )
  @JoinColumn({ name: 'certification_area_type_id' })
  areaType: CertificationAreaTypeEntity | null;
}
