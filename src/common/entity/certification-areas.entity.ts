import { Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';

import { BaseEntity } from '@/shared/entity';
import { NameColumn } from '@/shared/decorators';
import { JobCertificationEntity } from '@/job/entity/job-certifications.entity';
import { ContactCertificationEntity } from '@/auth/entity/contact-certifications.entity';

@Entity({ schema: 'common', name: 'certification_areas' })
export class CertificationAreaEntity extends BaseEntity {
    @PrimaryGeneratedColumn('uuid', { name: 'certification_area_id' })
    certificationAreaId: string;

    @NameColumn({ name: 'name', length: 255 })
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
