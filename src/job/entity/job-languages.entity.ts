import {
    Column,
    Entity,
    Index,
    JoinColumn,
    ManyToOne,
    PrimaryGeneratedColumn,
} from 'typeorm';

import { BaseEntity } from '@/shared/entity';
import { NameColumn } from '@/shared/decorators';
import { JobEntity } from '@/job/entity/jobs.entity';
import { LanguageEntity } from '@/common/entity/languages.entity';

@Entity({ schema: 'job', name: 'job_languages' })
@Index('IDX_JOB_LANGUAGES_DELETED_AT', ['deletedAt'])
export class JobLanguageEntity extends BaseEntity {
    @PrimaryGeneratedColumn('uuid', { name: 'job_language_id' })
    jobLanguageId: string;

    @Column({ name: 'job_id', type: 'uuid' })
    jobId: string;

    @Column({ name: 'language_id', type: 'uuid' })
    languageId: string;

    @NameColumn({ name: 'name', length: 255 })
    name: string;

    // Relations

    @ManyToOne(() => JobEntity, (job) => job.languages, {
        nullable: false,
        onDelete: 'CASCADE',
    })
    @JoinColumn({ name: 'job_id' })
    job: JobEntity;

    @ManyToOne(() => LanguageEntity, (language) => language.jobLanguages, {
        nullable: false,
        onDelete: 'SET NULL',
    })
    @JoinColumn({ name: 'language_id' })
    language: LanguageEntity;
}
