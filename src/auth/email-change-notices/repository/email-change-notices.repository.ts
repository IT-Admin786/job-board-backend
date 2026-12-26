import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { EmailChangeNoticeEntity } from '@/auth/email-change-notices/entity';

@Injectable()
export class EmailChangeNoticeRepository {
  constructor(
    @InjectRepository(EmailChangeNoticeEntity, 'postgres')
    private readonly repository: Repository<EmailChangeNoticeEntity>,
  ) {}

  transaction<T>(work: (manager: EntityManager) => Promise<T>) {
    return this.repository.manager.transaction(work);
  }

  async create(manager: EntityManager, contactId: string, email: string) {
    await manager.insert(EmailChangeNoticeEntity, { contactId, email });
  }

  // The oldest notice, row-locked; ones another run holds are skipped.
  lockNext(manager: EntityManager) {
    return manager
      .getRepository(EmailChangeNoticeEntity)
      .createQueryBuilder('notice')
      .orderBy('notice.createdAt', 'ASC')
      .limit(1)
      .setLock('pessimistic_write')
      .setOnLocked('skip_locked')
      .getOne();
  }

  async delete(manager: EntityManager, noticeId: string) {
    await manager.delete(EmailChangeNoticeEntity, { noticeId });
  }
}
