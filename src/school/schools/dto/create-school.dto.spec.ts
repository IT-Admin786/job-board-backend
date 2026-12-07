import { BadRequestException, ValidationPipe } from '@nestjs/common';

import { POSTGRES_MAX_INT } from '@/shared/constants';
import { SchoolLevelEnum } from '@/shared/types';
import { CreateSchoolDto } from './create-school.dto';
import { UpdateSchoolDto } from './update-school.dto';

// Same options as the global pipe in main.ts.
const validationPipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  transformOptions: { enableImplicitConversion: true },
});

const parseCreate = (body: Record<string, unknown>) =>
  validationPipe.transform(body, {
    type: 'body',
    metatype: CreateSchoolDto,
  }) as Promise<CreateSchoolDto>;

const parseUpdate = (body: Record<string, unknown>) =>
  validationPipe.transform(body, {
    type: 'body',
    metatype: UpdateSchoolDto,
  }) as Promise<UpdateSchoolDto>;

const validSchool = {
  districtId: 'f759f5f3-8e13-4ca1-8555-7c3386db6590',
  name: 'Meridian School 1',
  slug: 'meridian-school-1',
};

describe('CreateSchoolDto', () => {
  describe('levels', () => {
    it('stays undefined when not sent, so the column default applies', async () => {
      const dto = await parseCreate(validSchool);

      expect(dto.levels).toBeUndefined();
    });

    it('accepts an explicit null, which the service stores as no levels', async () => {
      await expect(
        parseCreate({ ...validSchool, levels: null }),
      ).resolves.toMatchObject({ levels: null });
    });

    it('keeps the levels sent', async () => {
      await expect(
        parseCreate({ ...validSchool, levels: ['elementary', 'k_12'] }),
      ).resolves.toMatchObject({
        levels: [SchoolLevelEnum.ELEMENTARY, SchoolLevelEnum.K_12],
      });
    });

    it('stays undefined on update when not sent', async () => {
      const dto = await parseUpdate({ name: 'New name' });

      expect(dto.levels).toBeUndefined();
    });

    it('accepts an explicit null on update', async () => {
      await expect(parseUpdate({ levels: null })).resolves.toMatchObject({
        levels: null,
      });
    });

    it('rejects an unknown level', async () => {
      await expect(
        parseCreate({ ...validSchool, levels: ['college'] }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('studentCount', () => {
    it('accepts the largest value the column holds', async () => {
      await expect(
        parseCreate({ ...validSchool, studentCount: POSTGRES_MAX_INT }),
      ).resolves.toMatchObject({ studentCount: POSTGRES_MAX_INT });
    });

    it('rejects a value above the column limit', async () => {
      await expect(
        parseCreate({ ...validSchool, studentCount: POSTGRES_MAX_INT + 1 }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects a negative value', async () => {
      await expect(
        parseCreate({ ...validSchool, studentCount: -1 }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects a fraction', async () => {
      await expect(
        parseCreate({ ...validSchool, studentCount: 10.5 }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });
});
