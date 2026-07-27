import {
    Column,
    Entity,
    Index,
    JoinColumn,
    ManyToOne,
    PrimaryGeneratedColumn,
} from 'typeorm';

import { NameColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';
import { JobEntity } from '@/job/entity/jobs.entity';
import { TypeEntity } from './types.entity';

@Entity({ schema: 'job', name: 'job_types' })
@Index('IDX_JOB_JOB_TYPES_DELETED_AT', ['deletedAt'])
export class JobTypeEntity extends BaseEntity {
    @PrimaryGeneratedColumn('uuid', { name: 'job_type_id' })
    jobTypeId: string;

    @Column({ name: 'job_id', type: 'uuid' })
    jobId: string;

    @Column({ name: 'type_id', type: 'uuid' })
    typeId: string;

    @NameColumn({ name: 'name', length: 255, unique: true })
    name: string;

    // Relations

    @ManyToOne(() => JobEntity, (job) => job.types, {
        nullable: false,
        onDelete: 'CASCADE',
    })
    @JoinColumn({ name: 'job_id' })
    job: JobEntity;

    @ManyToOne(() => TypeEntity, (type) => type.jobTypes, {
        nullable: false,
        onDelete: 'SET NULL',
    })
    @JoinColumn({ name: 'type_id' })
    type: TypeEntity;
}
