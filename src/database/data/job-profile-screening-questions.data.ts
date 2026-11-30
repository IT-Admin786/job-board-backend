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
    {
      profile: 'School Counselor',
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
          screeningQuestion: 'Mandated Reporter Training',
          isRequired: true,
          idealAnswers: ['true'],
        },
        {
          screeningQuestion: 'Grade Levels Taught',
          idealAnswers: ['middle', 'high'],
        },
        {
          screeningQuestion: 'Professional Languages',
          idealAnswers: ['spanish'],
        },
      ],
    },
    {
      profile: 'School Nurse',
      questions: [
        {
          screeningQuestion: 'Valid Credential',
          dealBreaker: true,
          isRequired: true,
          idealAnswers: ['true'],
        },
        {
          screeningQuestion: 'CPR and First Aid',
          dealBreaker: true,
          isRequired: true,
          idealAnswers: ['true'],
        },
        {
          screeningQuestion: 'Personal Care Support',
          isRequired: true,
          idealAnswers: ['true'],
        },
        {
          screeningQuestion: 'Available Start Date',
        },
      ],
    },
    {
      profile: 'Occupational Therapist',
      questions: [
        {
          screeningQuestion: 'Valid Credential',
          dealBreaker: true,
          isRequired: true,
          idealAnswers: ['true'],
        },
        {
          screeningQuestion: 'Assessment Experience',
          isRequired: true,
          idealAnswers: ['true'],
        },
        {
          screeningQuestion: 'Caseload Size',
          idealAnswers: ['30'],
        },
        {
          screeningQuestion: 'Service Delivery Mode',
          idealAnswers: ['in_person', 'hybrid'],
        },
      ],
    },
    {
      profile: 'Board Certified Behavior Analyst',
      questions: [
        {
          screeningQuestion: 'Behavior Analysis Certification',
          dealBreaker: true,
          isRequired: true,
          idealAnswers: ['bcba'],
        },
        {
          screeningQuestion: 'Behavior Intervention Plans',
          isRequired: true,
          idealAnswers: ['true'],
        },
        {
          screeningQuestion: 'Crisis Intervention Training',
          idealAnswers: ['true'],
        },
        {
          screeningQuestion: 'Paraprofessional Supervision',
          idealAnswers: ['true'],
        },
      ],
    },
    {
      profile: 'Registered Behavior Technician',
      questions: [
        {
          screeningQuestion: 'Behavior Analysis Certification',
          dealBreaker: true,
          isRequired: true,
          idealAnswers: ['rbt', 'bcaba', 'bcba'],
        },
        {
          screeningQuestion: 'Background Check',
          dealBreaker: true,
          isRequired: true,
          idealAnswers: ['true'],
        },
        {
          screeningQuestion: 'Crisis Intervention Training',
          idealAnswers: ['true'],
        },
        {
          screeningQuestion: 'Schedule Preference',
        },
      ],
    },
    {
      profile: 'Adapted Physical Education Teacher',
      questions: [
        {
          screeningQuestion: 'Valid Credential',
          dealBreaker: true,
          isRequired: true,
          idealAnswers: ['true'],
        },
        {
          screeningQuestion: 'CPR and First Aid',
          isRequired: true,
          idealAnswers: ['true'],
        },
        {
          screeningQuestion: 'Years of Classroom Teaching',
          idealAnswers: ['2'],
        },
        {
          screeningQuestion: 'Grade Levels Taught',
          idealAnswers: ['elementary', 'middle', 'high'],
        },
      ],
    },
    {
      profile: 'Special Education Program Administrator',
      questions: [
        {
          screeningQuestion: 'Valid Credential',
          dealBreaker: true,
          isRequired: true,
          idealAnswers: ['true'],
        },
        {
          screeningQuestion: 'Paraprofessional Supervision',
          isRequired: true,
          idealAnswers: ['true'],
        },
        {
          screeningQuestion: 'Years of Experience',
          idealAnswers: ['5'],
        },
        {
          screeningQuestion: 'Highest Education Level',
          idealAnswers: ['master', 'doctorate'],
        },
      ],
    },
    {
      profile: 'Assistive Technology Specialist',
      questions: [
        {
          screeningQuestion: 'AAC Experience',
          isRequired: true,
          idealAnswers: ['speech_generating_device', 'core_vocabulary_board'],
        },
        {
          screeningQuestion: 'Student Populations',
          idealAnswers: ['autism', 'multiple_disabilities'],
        },
        {
          screeningQuestion: 'Service Delivery Mode',
        },
      ],
    },
    {
      profile: 'Special Education Office Coordinator',
      questions: [
        {
          screeningQuestion: 'Work Authorization',
          dealBreaker: true,
          isRequired: true,
          idealAnswers: ['true'],
        },
        {
          screeningQuestion: 'Professional Languages',
          idealAnswers: ['spanish'],
        },
        {
          screeningQuestion: 'Schedule Preference',
          idealAnswers: ['full_time'],
        },
      ],
    },
    {
      profile: 'School Custodian',
      questions: [
        {
          screeningQuestion: 'Background Check',
          dealBreaker: true,
          isRequired: true,
          idealAnswers: ['true'],
        },
        {
          screeningQuestion: 'Schedule Preference',
          idealAnswers: ['full_time', 'either'],
        },
      ],
    },
    {
      profile: 'Nutrition Services Assistant',
      questions: [
        {
          screeningQuestion: 'Background Check',
          dealBreaker: true,
          isRequired: true,
          idealAnswers: ['true'],
        },
        {
          screeningQuestion: 'Schedule Preference',
          idealAnswers: ['part_time', 'either'],
        },
        {
          screeningQuestion: 'Extended School Year',
          idealAnswers: ['true'],
        },
      ],
    },
    {
      profile: 'Teacher of the Deaf and Hard of Hearing',
      questions: [
        {
          screeningQuestion: 'Valid Credential',
          dealBreaker: true,
          isRequired: true,
          idealAnswers: ['true'],
        },
        {
          screeningQuestion: 'Professional Languages',
          dealBreaker: true,
          isRequired: true,
          idealAnswers: ['asl'],
        },
        {
          screeningQuestion: 'Special Education Credential',
          idealAnswers: ['true'],
        },
        {
          screeningQuestion: 'Student Populations',
          idealAnswers: ['deaf_hard_of_hearing'],
        },
      ],
    },
  ];
