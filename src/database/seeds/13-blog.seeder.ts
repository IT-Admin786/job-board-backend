import type { DataSource, EntityManager } from 'typeorm';
import type { Seeder } from 'typeorm-extension';

import { StaffEntity } from '@/auth/staffs/entity';
import { BlogCommentEntity } from '@/blog/blog-comments/entity';
import { BlogMediaEntity } from '@/blog/blog-media/entity';
import { BlogTagEntity } from '@/blog/blog-tags/entity';
import { BlogEntity } from '@/blog/blogs/entity';
import { MediaEntity } from '@/blog/media/entity';
import { TagEntity } from '@/blog/tags/entity';
import { BlogStatusEnum } from '@/blog/types';
import {
  BLOG_TAGS,
  BlogCommentSeed,
  BLOGS,
  BlogSeed,
} from '@/database/data/blogs.data';
import { slugify } from '@/database/utils/slugify';
import { JobCategoryEntity } from '@/job/job-categories/entity';
import { MediaTypeEnum } from '@/shared/types';

const DAY_MS = 24 * 60 * 60 * 1000;
const META_TITLE_SUFFIX = ' | Every Special Child';

/**
 * Creates the curated blog tags and blogs from src/database/data/blogs.data.ts,
 * each with its tags, job category (matched by name from the job category
 * seeder), a featured image, optional content media and comments with
 * replies. Blogs are authored by the first staff member (the superadmin).
 * Re-runnable: reuses existing tags/media and skips blogs whose slug exists.
 */
export class BlogSeeder implements Seeder {
  async run(dataSource: DataSource) {
    const [author] = await dataSource.getRepository(StaffEntity).find({
      order: { createdAt: 'ASC' },
      take: 1,
    });

    if (!author) {
      console.log('[WARN] No staff found, skipping blog seeding');
      return;
    }

    const tagIdByName = await this.findOrCreateTags(dataSource);

    for (const seed of BLOGS) {
      const slug = slugify(seed.title);
      const existingBlog = await dataSource
        .getRepository(BlogEntity)
        .findOne({ where: { slug } });

      if (existingBlog) {
        continue;
      }

      const jobCategory = await dataSource
        .getRepository(JobCategoryEntity)
        .findOne({ where: { name: seed.jobCategory } });

      if (!jobCategory) {
        console.log(
          `[WARN] Job category "${seed.jobCategory}" not found, skipping blog "${seed.title}"`,
        );
        continue;
      }

      // A blog and everything attached to it is saved together.
      await dataSource.transaction(async (manager) => {
        await this.createBlog(
          manager,
          seed,
          slug,
          author.staffId,
          jobCategory.jobCategoryId,
          tagIdByName,
        );
      });
    }
  }

  private async findOrCreateTags(dataSource: DataSource) {
    const tagRepository = dataSource.getRepository(TagEntity);
    const tagIdByName = new Map<string, string>();

    for (const name of BLOG_TAGS) {
      const tag =
        (await tagRepository.findOne({ where: { name } })) ??
        (await tagRepository.save(tagRepository.create({ name })));

      tagIdByName.set(name, tag.tagId);
    }

    return tagIdByName;
  }

  private async createBlog(
    manager: EntityManager,
    seed: BlogSeed,
    slug: string,
    authorId: string,
    jobCategoryId: string,
    tagIdByName: Map<string, string>,
  ) {
    const isDraft = seed.status === BlogStatusEnum.DRAFT;
    const publishedAt = isDraft
      ? null
      : new Date(Date.now() - seed.publishedDaysAgo * DAY_MS);
    const contentImage = seed.contentImage
      ? await this.findOrCreateContentImage(manager, slug, seed.contentImage)
      : null;

    const blog = await manager.save(
      manager.create(BlogEntity, {
        title: seed.title,
        slug,
        content: this.buildContent(seed, contentImage),
        excerpt: seed.excerpt,
        featuredImage: `https://picsum.photos/seed/${slug}/1200/630`,
        metaTitle: `${seed.title}${META_TITLE_SUFFIX}`.slice(0, 255),
        metaDescription: seed.excerpt,
        metaKeywords: seed.metaKeywords,
        authorId,
        jobCategoryId,
        likeCount: seed.likeCount,
        status: seed.status,
        publishedAt,
        createdAt: publishedAt ?? new Date(),
      }),
    );

    await manager.save(
      seed.tags.map((name) =>
        manager.create(BlogTagEntity, {
          blogId: blog.blogId,
          tagId: tagIdByName.get(name),
        }),
      ),
    );

    if (contentImage) {
      await manager.save(
        manager.create(BlogMediaEntity, {
          blogId: blog.blogId,
          mediaId: contentImage.mediaId,
        }),
      );
    }

    for (const comment of seed.comments ?? []) {
      const parent = await this.createComment(
        manager,
        blog.blogId,
        comment,
        publishedAt,
        null,
      );

      for (const reply of comment.replies ?? []) {
        await this.createComment(
          manager,
          blog.blogId,
          reply,
          publishedAt,
          parent.blogCommentId,
        );
      }
    }
  }

  private async findOrCreateContentImage(
    manager: EntityManager,
    slug: string,
    image: NonNullable<BlogSeed['contentImage']>,
  ) {
    const fileUrl = `https://picsum.photos/seed/${slug}-content/1024/576`;
    const existing = await manager.findOne(MediaEntity, {
      where: { fileUrl },
    });

    if (existing) {
      return existing;
    }

    return manager.save(
      manager.create(MediaEntity, {
        fileName: image.fileName,
        fileUrl,
        mediaType: MediaTypeEnum.IMAGE,
        mimeType: 'image/jpeg',
        fileSize: image.fileSize,
        altText: image.altText,
      }),
    );
  }

  private async createComment(
    manager: EntityManager,
    blogId: string,
    seed: Omit<BlogCommentSeed, 'replies'>,
    publishedAt: Date | null,
    parentCommentId: string | null,
  ) {
    const base = publishedAt?.getTime() ?? Date.now();

    return manager.save(
      manager.create(BlogCommentEntity, {
        blogId,
        parentCommentId,
        email: seed.email,
        phone: seed.phone,
        comment: seed.comment,
        status: seed.status,
        likeCount: seed.likeCount,
        createdAt: new Date(
          Math.min(base + seed.daysAfterPublish * DAY_MS, Date.now()),
        ),
      }),
    );
  }

  private buildContent(seed: BlogSeed, contentImage: MediaEntity | null) {
    const html = seed.sections.map((section, index) => {
      const parts: string[] = [];

      if (section.heading) {
        parts.push(`<h2>${section.heading}</h2>`);
      }

      parts.push(...section.paragraphs.map((text) => `<p>${text}</p>`));

      if (section.list) {
        const items = section.list.map((item) => `<li>${item}</li>`).join('');
        parts.push(`<ul>${items}</ul>`);
      }

      if (index === 0 && contentImage) {
        parts.push(
          `<figure><img src="${contentImage.fileUrl}" alt="${contentImage.altText}" /><figcaption>${contentImage.altText}</figcaption></figure>`,
        );
      }

      return parts.join('\n');
    });

    return html.join('\n');
  }
}
