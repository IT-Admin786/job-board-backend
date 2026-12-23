import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import {
  CreateJobApplicationDto,
  UpdateJobApplicationDto,
  UpdatePublicJobApplicationDto,
} from '@/job/job-application/dto';
import { EducationLevel } from '@/shared/types';

const SAVE_DTOS = [
  ['CreateJobApplicationDto', CreateJobApplicationDto],
  ['UpdateJobApplicationDto', UpdateJobApplicationDto],
  ['UpdatePublicJobApplicationDto', UpdatePublicJobApplicationDto],
] as const;

function education(nameOfSchool: string, isCurrentlyPersuing: boolean) {
  return {
    nameOfSchool,
    educationLevel: EducationLevel.HIGH_SCHOOL,
    isCurrentlyPersuing,
  };
}

// Whether the educations list fails the single currently pursuing rule;
// other validation errors of the partial body are ignored.
async function failsSinglePursuing(
  dto: (typeof SAVE_DTOS)[number][1],
  educations: ReturnType<typeof education>[],
) {
  const errors = await validate(plainToInstance(dto, { educations }));

  return errors.some(
    (error) =>
      error.property === 'educations' &&
      error.constraints?.isSingleCurrentlyPursuing != null,
  );
}

describe.each(SAVE_DTOS)('%s educations', (_name, dto) => {
  it('accepts no currently pursuing education', async () => {
    await expect(
      failsSinglePursuing(dto, [
        education('First School', false),
        education('Second School', false),
      ]),
    ).resolves.toBe(false);
  });

  it('accepts one currently pursuing education', async () => {
    await expect(
      failsSinglePursuing(dto, [
        education('Done School', false),
        education('Current School', true),
      ]),
    ).resolves.toBe(false);
  });

  it('rejects two currently pursuing educations', async () => {
    await expect(
      failsSinglePursuing(dto, [
        education('First School', true),
        education('Second School', true),
      ]),
    ).resolves.toBe(true);
  });
});
