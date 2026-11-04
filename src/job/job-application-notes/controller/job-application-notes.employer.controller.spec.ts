import { createMock } from '@golevelup/ts-jest';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Test, TestingModule } from '@nestjs/testing';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { ContactEntity } from '@/auth/contacts/entity';
import {
  CreateJobApplicationNoteDto,
  FindJobApplicationNoteDto,
} from '@/job/job-application-notes/dto';
import { JobApplicationNoteEntity } from '@/job/job-application-notes/entity';
import { JobApplicationNotesService } from '@/job/job-application-notes/service';
import { EmployerJwtAuthGuard } from '@/shared/modules/authentication/guard';
import { JobApplicationNotesEmployerController } from './job-application-notes.employer.controller';

const JOB_APPLICATION_ID = '7a1d2f9e-3c4b-4e5f-8a6b-1c2d3e4f5a6b';
const NOTE_ID = '3f1c2b4a-5d6e-4f70-8a9b-0c1d2e3f4a5b';

describe('JobApplicationNotesEmployerController', () => {
  let controller: JobApplicationNotesEmployerController;
  let service: JobApplicationNotesService;

  const employer = {
    contactId: 'contact-1',
    schoolId: 'school-1',
  } as ContactEntity;
  const data = { jobApplicationNoteId: NOTE_ID } as JobApplicationNoteEntity;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobApplicationNotesEmployerController],
      providers: [
        {
          provide: JobApplicationNotesService,
          useValue: createMock<JobApplicationNotesService>(),
        },
      ],
    }).compile();

    controller = module.get<JobApplicationNotesEmployerController>(
      JobApplicationNotesEmployerController,
    );
    service = module.get<JobApplicationNotesService>(
      JobApplicationNotesService,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('is protected by the employer auth guard', () => {
    const guards = Reflect.getMetadata(
      GUARDS_METADATA,
      JobApplicationNotesEmployerController,
    ) as unknown[];

    expect(guards).toContain(EmployerJwtAuthGuard);
  });

  it('creates a note', async () => {
    const dto = { note: 'Strong portfolio' };
    const spy = jest.spyOn(service, 'create').mockResolvedValue(data);

    await expect(
      controller.create(employer, JOB_APPLICATION_ID, dto),
    ).resolves.toEqual({
      success: true,
      message: 'Job-application note created successfully',
      data,
    });
    expect(spy).toHaveBeenCalledWith(employer, JOB_APPLICATION_ID, dto);
  });

  it('lists notes', async () => {
    const dto = { page: 1, limit: 10 };
    const spy = jest
      .spyOn(service, 'findAll')
      .mockResolvedValue({ data: [data], total: 1 });

    await expect(
      controller.findAll(employer, JOB_APPLICATION_ID, dto),
    ).resolves.toEqual({
      success: true,
      message: 'Job-application notes fetched successfully',
      data: [data],
      total: 1,
    });
    expect(spy).toHaveBeenCalledWith(employer, JOB_APPLICATION_ID, dto);
  });

  it('updates a note', async () => {
    const dto = { note: 'Updated' };
    const spy = jest.spyOn(service, 'update').mockResolvedValue(data);

    await expect(
      controller.update(employer, JOB_APPLICATION_ID, NOTE_ID, dto),
    ).resolves.toEqual({
      success: true,
      message: 'Job-application note updated successfully',
      data,
    });
    expect(spy).toHaveBeenCalledWith(
      employer,
      JOB_APPLICATION_ID,
      NOTE_ID,
      dto,
    );
  });

  it('deletes a note', async () => {
    const spy = jest.spyOn(service, 'remove').mockResolvedValue(undefined);

    await expect(
      controller.remove(employer, JOB_APPLICATION_ID, NOTE_ID),
    ).resolves.toEqual({
      success: true,
      message: 'Job-application note deleted successfully',
    });
    expect(spy).toHaveBeenCalledWith(employer, JOB_APPLICATION_ID, NOTE_ID);
  });

  describe('body validation', () => {
    const validateBody = (body: Record<string, unknown>) =>
      validate(plainToInstance(CreateJobApplicationNoteDto, body));

    it('accepts a note', async () => {
      await expect(validateBody({ note: 'Good fit' })).resolves.toHaveLength(0);
    });

    it.each([
      ['missing', {}],
      ['empty', { note: '' }],
      ['whitespace only', { note: '   ' }],
      ['too long', { note: 'a'.repeat(5001) }],
      ['not a string', { note: 42 }],
    ])('rejects a %s note', async (_, body) => {
      const errors = await validateBody(body);

      expect(errors.map((error) => error.property)).toEqual(['note']);
    });

    it('rejects an invalid sort order', async () => {
      const errors = await validate(
        plainToInstance(FindJobApplicationNoteDto, { sortOrder: 'up' }),
      );

      expect(errors.map((error) => error.property)).toEqual(['sortOrder']);
    });
  });
});
