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
import { ActiveStatusEnum } from '@/shared/types';

@Entity({ schema: 'blog', name: 'tags' })
@Index('IDX_TAGS_DELETED_AT', ['deletedAt'])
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
    name: 'status',
    type: 'enum',
    enum: ActiveStatusEnum,
    default: ActiveStatusEnum.ACTIVE,
  })
  status: ActiveStatusEnum;

  // Relations

  @OneToMany(() => BlogTagEntity, (blogTag) => blogTag.tag)
  blogTags: BlogTagEntity[];
}
