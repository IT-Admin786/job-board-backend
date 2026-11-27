import { JobProfileScreeningQuestionsSeed } from '@/database/types/seed-data';

/**
 * Fixed placeholder ids for screening questions. screening_question_id is a
 * plain uuid until it is mapped to its own table; swap these for the real
 * question ids then. Fixed values keep the seeders re-runnable.
 */
const SCREENING_QUESTION_IDS = {
  WORK_AUTHORIZATION: '5c1f0a3e-1b7d-4c2a-9a01-000000000001',
  VALID_CREDENTIAL: '5c1f0a3e-1b7d-4c2a-9a01-000000000002',
  BACKGROUND_CHECK: '5c1f0a3e-1b7d-4c2a-9a01-000000000003',
  YEARS_OF_EXPERIENCE: '5c1f0a3e-1b7d-4c2a-9a01-000000000004',
  CASELOAD_SIZE: '5c1f0a3e-1b7d-4c2a-9a01-000000000005',
  AVAILABLE_START_DATE: '5c1f0a3e-1b7d-4c2a-9a01-000000000006',
  IEP_EXPERIENCE: '5c1f0a3e-1b7d-4c2a-9a01-000000000007',
};

/**
 * Screening questions attached to job profiles, with their ideal answers.
 * Covers deal breakers, required/optional, a deactivated question, a
 * question with no ideal answers, and the same question on several profiles.
 */
export const JOB_PROFILE_SCREENING_QUESTIONS: JobProfileScreeningQuestionsSeed[] =
  [
    {
      profile: 'Special Education Teacher',
      questions: [
        {
          screeningQuestionId: SCREENING_QUESTION_IDS.WORK_AUTHORIZATION,
          dealBreaker: true,
          isRequired: true,
          idealAnswers: ['true'],
        },
        {
          screeningQuestionId: SCREENING_QUESTION_IDS.VALID_CREDENTIAL,
          dealBreaker: true,
          isRequired: true,
          idealAnswers: ['true'],
        },
        {
          screeningQuestionId: SCREENING_QUESTION_IDS.IEP_EXPERIENCE,
          isRequired: true,
          idealAnswers: ['true'],
        },
        {
          screeningQuestionId: SCREENING_QUESTION_IDS.YEARS_OF_EXPERIENCE,
          idealAnswers: ['2', '3', '5'],
        },
        {
          screeningQuestionId: SCREENING_QUESTION_IDS.AVAILABLE_START_DATE,
        },
      ],
    },
    {
      profile: 'Speech Language Pathologist',
      questions: [
        {
          screeningQuestionId: SCREENING_QUESTION_IDS.WORK_AUTHORIZATION,
          dealBreaker: true,
          isRequired: true,
          idealAnswers: ['true'],
        },
        {
          screeningQuestionId: SCREENING_QUESTION_IDS.VALID_CREDENTIAL,
          dealBreaker: true,
          isRequired: true,
          idealAnswers: ['true'],
        },
        {
          screeningQuestionId: SCREENING_QUESTION_IDS.CASELOAD_SIZE,
          isRequired: true,
          idealAnswers: ['40', '55'],
        },
        {
          screeningQuestionId: SCREENING_QUESTION_IDS.AVAILABLE_START_DATE,
          idealAnswers: ['2026-08-01'],
        },
      ],
    },
    {
      profile: 'Paraprofessional Aide',
      questions: [
        {
          screeningQuestionId: SCREENING_QUESTION_IDS.BACKGROUND_CHECK,
          dealBreaker: true,
          isRequired: true,
          idealAnswers: ['true'],
        },
        {
          screeningQuestionId: SCREENING_QUESTION_IDS.YEARS_OF_EXPERIENCE,
          idealAnswers: ['1'],
        },
        {
          screeningQuestionId: SCREENING_QUESTION_IDS.IEP_EXPERIENCE,
          deactivated: true,
          idealAnswers: ['true'],
        },
      ],
    },
    {
      profile: 'School Psychologist',
      questions: [
        {
          screeningQuestionId: SCREENING_QUESTION_IDS.VALID_CREDENTIAL,
          dealBreaker: true,
          isRequired: true,
          idealAnswers: ['true'],
        },
        {
          screeningQuestionId: SCREENING_QUESTION_IDS.CASELOAD_SIZE,
          idealAnswers: ['60'],
        },
      ],
    },
  ];
