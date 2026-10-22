import {
  Column,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { BlogTagEntity } from '@/blog/blog-tags/entity';
import { NameColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'blog', name: 'tags' })
@Index('IDX_TAGS_DELETED_AT', ['deletedAt'])
@Index('IDX_TAGS_DEACTIVATED_AT', ['deactivatedAt'])
@Index('UQ_TAGS_NAME', ['name'], {
  unique: true,
  where: `"deleted_at" IS NULL`,
})
export class TagEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'tag_id' })
  tagId: string;

  @NameColumn({ name: 'name' })
  name: string;

  @Column({
    name: 'deactivated_at',
    type: 'timestamp',
    nullable: true,
  })
  deactivatedAt: Date | null;

  // Relations

  @OneToMany(() => BlogTagEntity, (blogTag) => blogTag.tag)
  blogTags: BlogTagEntity[];
}
