import { JobProfileScreeningQuestionsSeed } from '@/database/types/seed-data';

/**
 * Screening questions (by label, from SCREENING_QUESTIONS) attached to job
 * profiles, with their ideal answers.
 * Covers deal breakers, required/optional, a deactivated question, a
 * question with no ideal answers, and the same question on several profiles.
 */
export const JOB_PROFILE_SCREENING_QUESTIONS: JobProfileScreeningQuestionsSeed[] =
  [
    {
      profile: 'Special Education Teacher',
      questions: [
        {
          screeningQuestion: 'Work Authorization',
          dealBreaker: true,
          isRequired: true,
          idealAnswers: ['true'],
        },
        {
          screeningQuestion: 'Valid Credential',
          dealBreaker: true,
          isRequired: true,
          idealAnswers: ['true'],
        },
        {
          screeningQuestion: 'IEP Experience',
          isRequired: true,
          idealAnswers: ['true'],
        },
        {
          screeningQuestion: 'Years of Experience',
          idealAnswers: ['2', '3', '5'],
        },
        {
          screeningQuestion: 'Available Start Date',
        },
      ],
    },
    {
      profile: 'Speech Language Pathologist',
      questions: [
        {
          screeningQuestion: 'Work Authorization',
          dealBreaker: true,
          isRequired: true,
          idealAnswers: ['true'],
        },
        {
          screeningQuestion: 'Valid Credential',
          dealBreaker: true,
          isRequired: true,
          idealAnswers: ['true'],
        },
        {
          screeningQuestion: 'Caseload Size',
          isRequired: true,
          idealAnswers: ['40', '55'],
        },
        {
          screeningQuestion: 'Available Start Date',
          idealAnswers: ['2026-08-01'],
        },
      ],
    },
    {
      profile: 'Paraprofessional Aide',
      questions: [
        {
          screeningQuestion: 'Background Check',
          dealBreaker: true,
          isRequired: true,
          idealAnswers: ['true'],
        },
        {
          screeningQuestion: 'Years of Experience',
          idealAnswers: ['1'],
        },
        {
          screeningQuestion: 'IEP Experience',
          deactivated: true,
          idealAnswers: ['true'],
        },
      ],
    },
    {
      profile: 'School Psychologist',
      questions: [
        {
          screeningQuestion: 'Valid Credential',
          dealBreaker: true,
          isRequired: true,
          idealAnswers: ['true'],
        },
        {
          screeningQuestion: 'Caseload Size',
          idealAnswers: ['60'],
        },
      ],
    },
  ];
