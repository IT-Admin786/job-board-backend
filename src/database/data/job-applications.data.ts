import { JobApplicationSeed } from '@/database/types/seed-data';
import { JobApplicationStatusEnum } from '@/job/types';

/**
 * Who applied where. `candidate` is "First Last" from CANDIDATES, `job` is a
 * job title from showcase-jobs.data.ts or jobs.json. `daysAgo` is when the
 * application was submitted. Notes are written by the job's employer contact
 * (only for jobs at a school that has one).
 */

const { DRAFT, APPLIED, SHORTLISTED, HIRED, REJECTED } =
  JobApplicationStatusEnum;

const LA_SET = 'Special Education Teacher, Mild/Moderate – Los Angeles, CA';
const LA_PSYCH = 'School Psychologist – Los Angeles, CA';
const LA_NURSE = 'School Nurse (RN) – Los Angeles, CA';
const LA_PARA =
  'Special Education Paraprofessional (Part Time) – Los Angeles, CA';
const SD_SLP = 'Speech Language Pathologist – San Diego, CA';
const SD_BCBA = 'Board Certified Behavior Analyst (BCBA) – San Diego, CA';
const HOU_SET = 'Special Education Teacher, Life Skills – Houston, TX';
const HOU_SLP = 'Bilingual Speech Language Pathologist (Spanish) – Houston, TX';
const HOU_OT = 'Occupational Therapist (Contract) – Houston, TX';
const HOU_RBT = 'Registered Behavior Technician (RBT) – Houston, TX';
const MIA_ESE = 'ESE Teacher, Autism Program – Miami, FL';
const SEA_OT = 'School-Based Occupational Therapist – Seattle, WA';
const SEA_AT = 'Assistive Technology Specialist – Seattle, WA';
const SEA_SLP_CF = 'Speech Language Pathologist, Clinical Fellow – Seattle, WA';
const CHI_SET = 'Diverse Learner Teacher (LBS1) – Chicago, IL';
const CHI_BCBA = 'Behavior Analyst (BCBA) – Chicago, IL';
const CHI_PARA = 'Special Education Classroom Assistant – Chicago, IL';
const NYC_PSYCH = 'Bilingual School Psychologist (Spanish) – New York, NY';
const NYC_SET = 'Special Education Teacher, 12:1:1 – New York, NY';
const AUS_APE = 'Adapted Physical Education Teacher – Austin, TX';
const ATL_COUNSELOR = 'School Counselor, Transition Focus – Atlanta, GA';
const PHX_COUNSELOR = 'Elementary School Counselor – Phoenix, AZ';
const FRESNO_ADMIN = 'Special Education Program Administrator – Fresno, CA';
const LEGACY_SB_SET =
  'Special Education Teacher Job in Santa Barbara, CA (SY 2026-27)';
const LEGACY_SD_SET =
  'Special Education Teacher Job in San Diego, CA SY 2026-27';
const LEGACY_SJ_SLP = 'Speech Language Pathologist Job in San Jose, CA';
const LEGACY_FREMONT_PARA = 'Paraprofessional Aide Job in Fremont, CA';

export const JOB_APPLICATIONS: JobApplicationSeed[] = [
  {
    candidate: 'Emily Carter',
    job: LA_SET,
    status: HIRED,
    daysAgo: 30,
    referralSource: 'Every Special Child website',
    coverLetter: true,
    remark: 'Offer accepted. Start date confirmed for the spring semester.',
    notes: [
      'Strong demo lesson on fractions with visual supports. Classroom management was excellent.',
      'References from both principals were glowing. Recommending offer at Step 6.',
    ],
  },
  {
    candidate: 'Emily Carter',
    job: LEGACY_SB_SET,
    status: REJECTED,
    daysAgo: 110,
    referralSource: 'Indeed',
    remark: 'Candidate withdrew to stay in the Los Angeles area.',
  },
  {
    candidate: 'Daniel Morales',
    job: LA_SET,
    status: SHORTLISTED,
    daysAgo: 4,
    referralSource: 'LinkedIn',
    coverLetter: true,
    notes: [
      'Bilingual Spanish, extensive support needs background. Could be a fit for the SDC opening as well.',
    ],
  },
  {
    candidate: 'Daniel Morales',
    job: LEGACY_SD_SET,
    status: REJECTED,
    daysAgo: 115,
    referralSource: 'Indeed',
    remark: 'Position filled internally.',
  },
  {
    candidate: 'Ashley Nguyen',
    job: LA_SET,
    status: APPLIED,
    daysAgo: 2,
    referralSource: 'Job fair',
  },
  { candidate: 'Ashley Nguyen', job: CHI_SET, status: DRAFT, daysAgo: 1 },
  {
    candidate: 'Marcus Bennett',
    job: HOU_SET,
    status: SHORTLISTED,
    daysAgo: 1,
    referralSource: 'District website',
    notes: [
      '12 years of life skills experience and CPI certified. Schedule panel interview this week.',
    ],
  },
  {
    candidate: 'Marcus Bennett',
    job: FRESNO_ADMIN,
    status: APPLIED,
    daysAgo: 3,
    referralSource: 'LinkedIn',
    coverLetter: true,
  },
  {
    candidate: 'Sofia Ramirez',
    job: MIA_ESE,
    status: SHORTLISTED,
    daysAgo: 4,
    referralSource: 'Employee referral',
    notes: [
      'Referred by our autism program lead. Fluent Spanish is a big plus for our families.',
    ],
  },
  {
    candidate: 'Jordan Ellis',
    job: CHI_SET,
    status: SHORTLISTED,
    daysAgo: 8,
    referralSource: 'Every Special Child website',
    notes: [
      'Great answers on UDL and progress monitoring. Second interview with the principal next Tuesday.',
    ],
  },
  {
    candidate: 'Jordan Ellis',
    job: NYC_SET,
    status: APPLIED,
    daysAgo: 10,
    referralSource: 'LinkedIn',
  },
  {
    candidate: 'Rachel Goldberg',
    job: NYC_SET,
    status: SHORTLISTED,
    daysAgo: 20,
    referralSource: 'Indeed',
    coverLetter: true,
  },
  {
    candidate: 'Rachel Goldberg',
    job: FRESNO_ADMIN,
    status: REJECTED,
    daysAgo: 4,
    referralSource: 'LinkedIn',
    remark: 'Administrative Services credential required for this role.',
  },
  {
    candidate: 'Lauren Mitchell',
    job: SD_SLP,
    status: APPLIED,
    daysAgo: 3,
    referralSource: 'Every Special Child website',
  },
  {
    candidate: 'Lauren Mitchell',
    job: LEGACY_SJ_SLP,
    status: HIRED,
    daysAgo: 120,
    referralSource: 'Indeed',
    remark: 'Completed the 2026 summer ESY assignment.',
  },
  {
    candidate: 'Gabriela Ortiz',
    job: HOU_SLP,
    status: SHORTLISTED,
    daysAgo: 15,
    referralSource: 'District website',
    coverLetter: true,
    notes: [
      'Bilingual evaluation experience confirmed. Asked for a sample bilingual report.',
      'Sample report received, very thorough. Moving to final round.',
    ],
  },
  {
    candidate: 'Gabriela Ortiz',
    job: SD_SLP,
    status: APPLIED,
    daysAgo: 2,
    referralSource: 'LinkedIn',
  },
  {
    candidate: "Kevin O'Connell",
    job: SEA_SLP_CF,
    status: HIRED,
    daysAgo: 70,
    referralSource: 'Job fair',
    remark: 'CF supervisor assigned. Started in September.',
    notes: [
      'UW grad, great clinical practicum feedback. Pairing with our lead SLP for CF supervision.',
    ],
  },
  {
    candidate: "Kevin O'Connell",
    job: SD_SLP,
    status: APPLIED,
    daysAgo: 1,
    referralSource: 'Every Special Child website',
  },
  {
    candidate: 'Mei Lin',
    job: SD_SLP,
    status: SHORTLISTED,
    daysAgo: 3,
    referralSource: 'Employee referral',
    notes: [
      '13 years with SFUSD, has supervised CFs. Strong candidate for lead SLP track.',
    ],
  },
  {
    candidate: 'Mei Lin',
    job: HOU_SLP,
    status: REJECTED,
    daysAgo: 16,
    referralSource: 'LinkedIn',
    remark: 'Spanish fluency is required for this bilingual caseload.',
  },
  {
    candidate: 'Jasmine Washington',
    job: LEGACY_FREMONT_PARA,
    status: HIRED,
    daysAgo: 105,
    referralSource: 'Indeed',
    remark: 'Hired for the 2026-27 school year.',
  },
  {
    candidate: 'Jasmine Washington',
    job: LA_PARA,
    status: APPLIED,
    daysAgo: 6,
    referralSource: 'Every Special Child website',
  },
  {
    candidate: 'Luis Hernandez',
    job: LA_PARA,
    status: SHORTLISTED,
    daysAgo: 7,
    referralSource: 'Job fair',
    notes: [
      'Six years as a 1:1 aide, CPI certified, bilingual. Fast-track to interview.',
    ],
  },
  {
    candidate: 'Luis Hernandez',
    job: HOU_RBT,
    status: APPLIED,
    daysAgo: 5,
    referralSource: 'Indeed',
  },
  {
    candidate: 'Brittany Cole',
    job: HOU_RBT,
    status: APPLIED,
    daysAgo: 4,
    referralSource: 'Indeed',
  },
  { candidate: 'Brittany Cole', job: LA_PARA, status: DRAFT, daysAgo: 2 },
  {
    candidate: 'Anthony Russo',
    job: CHI_PARA,
    status: HIRED,
    daysAgo: 12,
    referralSource: 'District website',
    remark: 'Assigned to the transition program at the high school.',
    notes: [
      'Great fit for the transition program; already knows several of our vocational partners.',
    ],
  },
  {
    candidate: 'Natalie Park',
    job: LA_PSYCH,
    status: SHORTLISTED,
    daysAgo: 12,
    referralSource: 'LinkedIn',
    coverLetter: true,
    notes: [
      'NCSP, threat assessment trained. Korean bilingual is valuable for our Koreatown schools.',
    ],
  },
  {
    candidate: 'Natalie Park',
    job: NYC_PSYCH,
    status: REJECTED,
    daysAgo: 14,
    referralSource: 'LinkedIn',
    remark: 'Spanish bilingual assessment required.',
  },
  {
    candidate: 'Omar Haddad',
    job: LA_PSYCH,
    status: APPLIED,
    daysAgo: 10,
    referralSource: 'Indeed',
  },
  {
    candidate: 'Omar Haddad',
    job: NYC_PSYCH,
    status: REJECTED,
    daysAgo: 13,
    referralSource: 'Indeed',
    remark: 'Spanish bilingual assessment required.',
  },
  {
    candidate: 'Hannah Schultz',
    job: LA_PSYCH,
    status: APPLIED,
    daysAgo: 6,
    referralSource: 'Every Special Child website',
  },
  { candidate: 'Hannah Schultz', job: NYC_PSYCH, status: DRAFT, daysAgo: 3 },
  {
    candidate: 'Tyler Brooks',
    job: ATL_COUNSELOR,
    status: SHORTLISTED,
    daysAgo: 7,
    referralSource: 'District website',
  },
  {
    candidate: 'Tyler Brooks',
    job: PHX_COUNSELOR,
    status: REJECTED,
    daysAgo: 80,
    referralSource: 'Indeed',
    remark: 'Position filled.',
  },
  {
    candidate: 'Isabel Cruz',
    job: PHX_COUNSELOR,
    status: HIRED,
    daysAgo: 85,
    referralSource: 'Employee referral',
    coverLetter: true,
    remark: 'Offer accepted.',
  },
  {
    candidate: 'Grace Okonkwo',
    job: LA_NURSE,
    status: SHORTLISTED,
    daysAgo: 2,
    referralSource: 'Every Special Child website',
    notes: [
      'Credentialed school nurse with g-tube and trach experience, exactly what the medically fragile program needs.',
    ],
  },
  {
    candidate: 'Christopher Diaz',
    job: LA_NURSE,
    status: APPLIED,
    daysAgo: 2,
    referralSource: 'Indeed',
    coverLetter: true,
  },
  {
    candidate: 'Megan Foster',
    job: SEA_OT,
    status: SHORTLISTED,
    daysAgo: 14,
    referralSource: 'LinkedIn',
    notes: [
      'Eight years school-based. Asked her to bring a sample sensory diet to the interview.',
    ],
  },
  {
    candidate: 'Megan Foster',
    job: HOU_OT,
    status: APPLIED,
    daysAgo: 30,
    referralSource: 'Every Special Child website',
  },
  {
    candidate: 'Ryan Patel',
    job: HOU_OT,
    status: SHORTLISTED,
    daysAgo: 31,
    referralSource: 'Every Special Child website',
    notes: ['Requisition paused pending budget approval. Keep candidate warm.'],
  },
  {
    candidate: 'Ryan Patel',
    job: SEA_OT,
    status: APPLIED,
    daysAgo: 12,
    referralSource: 'LinkedIn',
  },
  {
    candidate: 'Samantha Reed',
    job: SD_BCBA,
    status: HIRED,
    daysAgo: 18,
    referralSource: 'Employee referral',
    coverLetter: true,
    remark: 'Offer accepted. Will supervise the north-cluster RBT team.',
    notes: [
      'Excellent FBA work sample. Teachers on the panel loved how practical her plans are.',
      'Verbal offer made, written offer sent.',
    ],
  },
  {
    candidate: 'Samantha Reed',
    job: CHI_BCBA,
    status: REJECTED,
    daysAgo: 19,
    referralSource: 'LinkedIn',
    remark: 'Candidate withdrew after accepting another offer.',
  },
  {
    candidate: 'Andre Thompson',
    job: CHI_BCBA,
    status: SHORTLISTED,
    daysAgo: 20,
    referralSource: 'District website',
    notes: [
      'Former CPS teacher, led a PBIS rollout. Strong internal references.',
    ],
  },
  {
    candidate: 'Andre Thompson',
    job: SD_BCBA,
    status: REJECTED,
    daysAgo: 17,
    referralSource: 'LinkedIn',
    remark: 'Position filled.',
  },
  {
    candidate: 'Kayla Simmons',
    job: HOU_RBT,
    status: SHORTLISTED,
    daysAgo: 6,
    referralSource: 'Indeed',
    notes: [
      'Active RBT, pursuing BCBA. Could grow into a lead technician role.',
    ],
  },
  {
    candidate: 'Diego Vargas',
    job: HOU_RBT,
    status: APPLIED,
    daysAgo: 4,
    referralSource: 'Every Special Child website',
  },
  {
    candidate: 'Diego Vargas',
    job: LA_PARA,
    status: APPLIED,
    daysAgo: 8,
    referralSource: 'Indeed',
  },
  {
    candidate: 'Chris Walker',
    job: AUS_APE,
    status: SHORTLISTED,
    daysAgo: 17,
    referralSource: 'District website',
    coverLetter: true,
  },
  {
    candidate: 'Taylor Kim',
    job: SEA_AT,
    status: APPLIED,
    daysAgo: 7,
    referralSource: 'LinkedIn',
    coverLetter: true,
  },
];
