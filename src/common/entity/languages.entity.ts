import { Entity, Index, OneToMany, PrimaryGeneratedColumn } from 'typeorm';

import { NameColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';
import { JobLanguageEntity } from '@/job/entity/job-languages.entity';
import { ContactLanguageEntity } from '@/auth/entity/contact-languages.entity';

@Entity({ schema: 'common', name: 'languages' })
@Index('IDX_COMMON_LANGUAGES_DELETED_AT', ['deletedAt'])
export class LanguageEntity extends BaseEntity {
    @PrimaryGeneratedColumn('uuid', { name: 'language_id' })
    languageId: string;

    @NameColumn({ name: 'name', unique: true })
    name: string;

    // Relations

    @OneToMany(() => JobLanguageEntity, (jobLanguage) => jobLanguage.language, {
        nullable: true,
    })
    jobLanguages: JobLanguageEntity[] | null;

    @OneToMany(
        () => ContactLanguageEntity,
        (contactLanguage) => contactLanguage.language,
        {
            nullable: true,
        },
    )
    contactLanguages: ContactLanguageEntity[] | null;
}
