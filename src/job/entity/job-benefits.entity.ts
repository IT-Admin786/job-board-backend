import {
    Column,
    Entity,
    Index,
    JoinColumn,
    ManyToOne,
    PrimaryGeneratedColumn,
} from 'typeorm';

import { BaseEntity } from '@/shared/entity';
import { JobEntity } from '@/job/entity/jobs.entity';
import { BenefitEntity } from './benefits.entity';

@Entity({ schema: 'job', name: 'job_benefits' })
@Index('IDX_JOB_JOB_BENEFITS_DELETED_AT', ['deletedAt'])
export class JobBenefitEntity extends BaseEntity {
    @PrimaryGeneratedColumn('uuid', { name: 'job_benefit_id' })
    jobBenefitId: string;

    @Column({ name: 'job_id', type: 'uuid' })
    jobId: string;

    @Column({ name: 'benefit_id', type: 'uuid' })
    benefitId: string;

    @Column({ name: 'name', type: 'varchar', length: 255, unique: true })
    name: string;

    // Relations

    @ManyToOne(() => JobEntity, (job) => job.benefits, {
        nullable: false,
        onDelete: 'CASCADE',
    })
    @JoinColumn({ name: 'job_id' })
    job: JobEntity;

    @ManyToOne(() => BenefitEntity, (benefit) => benefit.jobBenefits, {
        nullable: false,
        onDelete: 'SET NULL',
    })
    @JoinColumn({ name: 'benefit_id' })
    benefit: BenefitEntity;
}
