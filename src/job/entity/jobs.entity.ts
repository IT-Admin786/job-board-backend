import {
    Column,
    Entity,
    Index,
    JoinColumn,
    ManyToOne,
    OneToMany,
    PrimaryGeneratedColumn,
} from 'typeorm';

import { JobContractDurationEnum, JobStatusEnum } from '@/job/types';
import { BaseEntity } from '@/shared/entity';
import { JobBenefitEntity } from '@/job/entity/job-benefits.entity';
import { JobTypeEntity } from '@/job/entity/job-types.entity';
import { JobLanguageEntity } from '@/job/entity/job-languages.entity';
import { JobAddressEntity } from '@/job/entity/job-addresses.entity';
import { JobRecruitmentTimelineEntity } from './job-recruitment-timelines.entity';

@Entity({ schema: 'job', name: 'jobs' })
@Index('IDX_JOBS_DELETED_AT', ['deletedAt'])
export class JobEntity extends BaseEntity {
    @PrimaryGeneratedColumn('uuid', { name: 'job_id' })
    jobId: string;

    @Column({ name: 'school_id', type: 'uuid' })
    schoolId: string;

    @Column({ name: 'title', type: 'varchar', length: 255 })
    title: string;

    @Column({ name: 'description', type: 'text' })
    description: string;

    @Column({
        name: 'recruitment_timeline',
        type: 'varchar',
        length: 255,
        nullable: true,
    })
    recruitmentTimeline: string | null;

    @Column({ name: 'recruitment_timeline_id', type: 'uuid' })
    recruitmentTimelineId: string;

    @Column({ name: 'no_of_positions', type: 'int', nullable: true })
    noOfPositions: number | null;

    @Column({ name: 'apply_from_url', type: 'text', nullable: true })
    applyFromUrl: string | null;

    @Column({
        name: 'location_type',
        type: 'varchar',
        length: 255,
        nullable: true,
    })
    locationType: string | null;

    @Column({ name: 'min_pay', type: 'int', nullable: true })
    minPay: number | null;

    @Column({ name: 'max_pay', type: 'int', nullable: true })
    maxPay: number | null;

    @Column({ name: 'show_pay_by', type: 'int', nullable: true })
    showPayBy: number | null;

    @Column({ name: 'urgently_needed', type: 'boolean', nullable: true })
    urgentlyNeeded: boolean | null;

    @Column({
        name: 'status',
        type: 'enum',
        enum: JobStatusEnum,
        default: JobStatusEnum.PENDING,
    })
    status: JobStatusEnum | null;

    @Column({ name: 'contract_duration', type: 'int', nullable: true })
    contractDuration: number | null;

    @Column({
        name: 'contract_duration_unit',
        type: 'enum',
        enum: JobContractDurationEnum,
        nullable: true,
    })
    contractDurationUnit: JobContractDurationEnum | null;

    @Column({ name: 'expected_hours', type: 'int', nullable: true })
    expectedHours: number | null;

    @Column({ name: 'posted_on', type: 'timestamp', nullable: true })
    postedOn: Date | null;

    @Column({ name: 'expires_at', type: 'timestamp', nullable: true })
    expiresAt: Date | null;

    // Relations

    @OneToMany(() => JobBenefitEntity, (benefit) => benefit.job, {
        nullable: true,
    })
    benefits: JobBenefitEntity[];

    @OneToMany(() => JobTypeEntity, (type) => type.job, {
        nullable: true,
    })
    types: JobTypeEntity[];

    @OneToMany(() => JobLanguageEntity, (language) => language.job, {
        nullable: true,
    })
    languages: JobLanguageEntity[];

    @OneToMany(() => JobAddressEntity, (address) => address.job, {
        nullable: true,
    })
    addresses: JobAddressEntity[];

    @ManyToOne(() => JobRecruitmentTimelineEntity, (timeline) => timeline.jobs, {
        nullable: false,
        onDelete: 'SET NULL',
    })
    @JoinColumn({ name: 'recruitment_timeline_id' })
    timeline: JobRecruitmentTimelineEntity;
}
