import {
  JobBenefitTemplateSeed,
  JobProfileSeed,
} from '@/database/types/seed-data';

/**
 * Job profiles with one template per template type. Template text may contain
 * `{{field}}` tokens (title, school, address, contractType, noOfPositions,
 * expectedHours...) which the seeder turns into the admin editor's FieldChip
 * markup for templates, and resolves against the real job for job content.
 */
export const JOB_PROFILES: JobProfileSeed[] = [
  {
    name: 'Special Education Teacher',
    jobCategory: 'Teacher',
    templates: {
      description:
        '{{school}} is hiring a {{title}} to lead instruction for students with mild to moderate support needs. You will design individualized instruction, write and implement IEPs, and partner with families and general education teachers so every student can access grade-level learning.',
      responsibilities: [
        'Develop, implement and monitor IEP goals for an assigned caseload',
        'Deliver differentiated, data-driven instruction in resource or special day class settings',
        'Lead annual and triennial IEP meetings in compliance with IDEA timelines',
        'Supervise and coach paraprofessionals assigned to the classroom',
        'Collaborate with related service providers, families and general education staff',
      ],
      requirements: [
        'Valid state Education Specialist credential (or eligibility for an intern credential)',
        "Bachelor's degree from an accredited university",
        'Working knowledge of IEP development and progress monitoring',
        'Ability to pass a fingerprint background check and TB clearance',
      ],
      preferredQualifications: [
        'Two or more years of special education classroom experience',
        'Experience with SEIS or a similar IEP management system',
        'Bilingual in Spanish and English',
      ],
    },
  },
  {
    name: 'Speech Language Pathologist',
    jobCategory: 'Nursing / Health',
    templates: {
      description:
        'Join {{school}} as a {{title}} supporting students with communication disorders from preschool through high school. You will assess, plan and deliver speech and language services in individual, small-group and push-in settings.',
      responsibilities: [
        'Conduct speech and language assessments and write evaluation reports',
        'Provide direct and consultative therapy aligned to IEP goals',
        'Manage a caseload and maintain accurate service logs for Medi-Cal billing',
        'Train teachers and aides on AAC devices and communication strategies',
        'Participate in IEP and student study team meetings',
      ],
      requirements: [
        "Master's degree in Speech-Language Pathology",
        'Current state SLP license or Speech-Language Pathology Services credential',
        'ASHA Certificate of Clinical Competence (CCC-SLP) or Clinical Fellowship eligibility',
      ],
      preferredQualifications: [
        'Experience with AAC assessment and implementation',
        'School-based experience with students with autism',
        'Bilingual assessment experience',
      ],
    },
  },
  {
    name: 'Paraprofessional Aide',
    jobCategory: 'Paraprofessional / Aide',
    templates: {
      description:
        '{{school}} is looking for a caring {{title}} to support students with disabilities in the classroom and on campus. You will work alongside a credentialed special education teacher to help every student take part in classroom learning.',
      responsibilities: [
        'Support students one-to-one or in small groups under teacher direction',
        'Implement behavior support plans and collect behavior data',
        'Assist students with personal care, mobility and transitions as needed',
        'Prepare instructional materials and help maintain a safe classroom',
      ],
      requirements: [
        'High school diploma or GED',
        '48 college units, an AA degree, or a passing score on a state paraprofessional exam',
        'Ability to lift up to 50 lbs and assist students with mobility',
      ],
      preferredQualifications: [
        'Experience working with children with autism or behavioral needs',
        'CPR / First Aid certification',
        'Registered Behavior Technician (RBT) credential',
      ],
    },
  },
  {
    name: 'School Psychologist',
    jobCategory: 'Counselor',
    templates: {
      description:
        '{{school}} seeks a {{title}} to provide psychoeducational assessment, counseling and consultation that help students succeed academically, socially and emotionally.',
      responsibilities: [
        'Conduct psychoeducational evaluations to determine special education eligibility',
        'Write comprehensive assessment reports and present findings at IEP meetings',
        'Provide individual and group counseling services',
        'Consult with teachers on behavior intervention and MTSS supports',
        'Support crisis response and threat assessment teams',
      ],
      requirements: [
        'Pupil Personnel Services credential with School Psychology authorization',
        "Master's or Ed.S. degree in School Psychology",
        'Proficiency with standardized cognitive and academic assessment tools',
      ],
      preferredQualifications: [
        'Nationally Certified School Psychologist (NCSP)',
        'Experience with functional behavior assessments',
        'Bilingual assessment experience in Spanish',
      ],
    },
  },
  {
    name: 'School Counselor',
    jobCategory: 'Counselor',
    templates: {
      description:
        'As a {{title}} at {{school}} you will deliver a comprehensive school counseling program that supports the academic, college and career, and social-emotional development of every student, including students with IEPs and 504 plans.',
      responsibilities: [
        'Provide individual and small-group counseling',
        'Develop academic and post-secondary plans with students and families',
        'Coordinate 504 plans and participate in IEP transition planning',
        'Lead classroom lessons on social-emotional learning',
      ],
      requirements: [
        'Pupil Personnel Services credential in School Counseling',
        "Master's degree in School Counseling or a related field",
      ],
      preferredQualifications: [
        'Experience with transition planning for students with disabilities',
        'Training in restorative practices',
      ],
    },
  },
  {
    name: 'School Nurse',
    jobCategory: 'Nursing / Health',
    templates: {
      description:
        '{{school}} is hiring a {{title}} to manage student health services, including students with complex medical needs, and to keep the campus healthy and compliant with state health mandates.',
      responsibilities: [
        'Develop individualized health plans and emergency care plans',
        'Perform vision, hearing and scoliosis screenings',
        'Administer medications and specialized health procedures',
        'Train staff on seizure, diabetes and allergy protocols',
        'Contribute health assessments to IEP evaluations',
      ],
      requirements: [
        'Active Registered Nurse (RN) license',
        "Bachelor's degree in Nursing",
        'School Nurse Services credential or eligibility to obtain one',
        'Current BLS / CPR certification',
      ],
      preferredQualifications: [
        'Pediatric or school health experience',
        'Experience with g-tube feeding and catheterization',
      ],
    },
  },
  {
    name: 'Occupational Therapist',
    jobCategory: 'Nursing / Health',
    templates: {
      description:
        'Support student independence as an {{title}} at {{school}}. You will evaluate and treat students whose fine motor, sensory processing and self-care needs affect their access to education.',
      responsibilities: [
        'Complete OT evaluations and write IEP goals',
        'Provide direct, small-group and consultative services',
        'Recommend classroom accommodations, assistive technology and sensory strategies',
        'Document services and progress toward IEP goals',
      ],
      requirements: [
        'Current state Occupational Therapist license',
        'NBCOT certification (OTR)',
        "Master's or doctoral degree in Occupational Therapy",
      ],
      preferredQualifications: [
        'School-based or pediatric experience',
        'Training in sensory integration (SIPT / EASI)',
      ],
    },
  },
  {
    name: 'Board Certified Behavior Analyst',
    jobCategory: 'Counselor',
    templates: {
      description:
        "{{school}} is seeking a {{title}} to lead the district's applied behavior analysis services, design behavior intervention plans and coach staff to implement them with fidelity.",
      responsibilities: [
        'Conduct functional behavior assessments (FBAs)',
        'Write and monitor behavior intervention plans (BIPs)',
        'Supervise and train RBTs and behavior paraprofessionals',
        'Analyze behavior data and adjust interventions',
        'Present behavior recommendations at IEP meetings',
      ],
      requirements: [
        'Current BCBA certification from the Behavior Analyst Certification Board',
        "Master's degree in ABA, Psychology, Special Education or a related field",
        'Experience writing FBAs and BIPs',
      ],
      preferredQualifications: [
        'School-based ABA experience',
        'Experience supervising RBT fieldwork hours',
      ],
    },
  },
  {
    name: 'Registered Behavior Technician',
    jobCategory: 'Paraprofessional / Aide',
    templates: {
      description:
        'Work directly with students as a {{title}} at {{school}}, implementing behavior plans designed by our BCBA team in classrooms and on campus.',
      responsibilities: [
        'Implement skill-acquisition and behavior reduction programs',
        'Collect and graph session data accurately',
        'Model and reinforce communication and social skills',
        'Communicate progress to the supervising BCBA and teacher',
      ],
      requirements: [
        'Active RBT credential (or willingness to obtain within 90 days)',
        'High school diploma or GED',
        'Ability to pass a fingerprint background check',
      ],
      preferredQualifications: [
        'One year of ABA experience with school-age children',
        'Crisis Prevention Intervention (CPI) training',
      ],
    },
  },
  {
    name: 'Adapted Physical Education Teacher',
    jobCategory: 'Teacher',
    templates: {
      description:
        '{{school}} is hiring an {{title}} to design and deliver physical education programs for students whose disabilities require modified instruction and equipment.',
      responsibilities: [
        'Assess motor skills and recommend APE services in IEPs',
        'Deliver APE instruction across multiple school sites',
        'Adapt equipment, games and activities for diverse abilities',
        'Coach Special Olympics and unified sports teams',
      ],
      requirements: [
        'Physical Education teaching credential with Adapted PE authorization',
        "Bachelor's degree in Kinesiology or Physical Education",
        "Valid driver's license for travel between sites",
      ],
      preferredQualifications: [
        'Experience coaching unified sports',
        "Master's degree in Adapted Physical Education",
      ],
    },
  },
  {
    name: 'Special Education Program Administrator',
    jobCategory: 'Management',
    templates: {
      description:
        '{{school}} is seeking a {{title}} to oversee special education programs, ensure IDEA compliance and lead a team of teachers, specialists and paraprofessionals.',
      responsibilities: [
        'Supervise and evaluate special education staff',
        'Monitor IEP compliance, timelines and state reporting',
        'Manage program budgets, staffing and caseload balancing',
        'Lead professional development for special education teams',
        'Represent the district in complex IEP and due-process matters',
      ],
      requirements: [
        'Administrative Services credential',
        'Education Specialist or Pupil Personnel Services credential',
        'Five or more years of special education experience',
      ],
      preferredQualifications: [
        'Prior experience as a program specialist or assistant principal',
        'Doctorate in Education Leadership',
      ],
    },
  },
  {
    name: 'Assistive Technology Specialist',
    jobCategory: 'IT / Technology',
    templates: {
      description:
        'As an {{title}} at {{school}} you will evaluate, configure and train students and staff on assistive technology and AAC devices that give students with disabilities access to the curriculum.',
      responsibilities: [
        'Conduct assistive technology assessments',
        'Configure and maintain AAC devices, switches and accessibility software',
        'Train students, families and staff on device use',
        'Manage the assistive technology lending library and inventory',
      ],
      requirements: [
        "Bachelor's degree in Special Education, Speech Pathology or Instructional Technology",
        'Experience with AAC devices and accessibility software',
      ],
      preferredQualifications: [
        'RESNA Assistive Technology Professional (ATP) certification',
        'Experience with Google and Microsoft accessibility tools',
      ],
    },
  },
  {
    name: 'Special Education Office Coordinator',
    jobCategory: 'Clerical',
    templates: {
      description:
        '{{school}} is hiring a {{title}} to keep the special education department running smoothly: scheduling IEP meetings, managing records and supporting families.',
      responsibilities: [
        'Schedule IEP meetings and send legally required notices',
        'Maintain confidential student records in SEIS',
        'Track assessment timelines and compliance reports',
        'Answer phones and assist families with paperwork',
      ],
      requirements: [
        'High school diploma or GED',
        'Two years of office or clerical experience',
        'Proficiency with Google Workspace or Microsoft Office',
      ],
      preferredQualifications: [
        'Experience in a school special education office',
        'Bilingual in Spanish and English',
      ],
    },
  },
  {
    name: 'School Custodian',
    jobCategory: 'Facilities / Maintenance',
    templates: {
      description:
        '{{school}} is hiring a {{title}} to keep classrooms, therapy rooms and common areas clean, safe and accessible for every student.',
      responsibilities: [
        'Clean and sanitize classrooms, restrooms and common areas',
        'Set up rooms for IEP meetings, assemblies and events',
        'Report and perform minor repairs and maintenance',
        'Keep accessible routes, ramps and lifts clear and operational',
      ],
      requirements: [
        'Ability to lift up to 50 lbs and operate cleaning equipment',
        'Ability to work evening shifts',
      ],
      preferredQualifications: [
        'Prior custodial experience in a school or healthcare setting',
      ],
    },
  },
  {
    name: 'Nutrition Services Assistant',
    jobCategory: 'Food Service',
    templates: {
      description:
        'Help students start the day right as a {{title}} at {{school}}. You will prepare and serve meals, including modified-texture and allergy-safe meals for students with special diets.',
      responsibilities: [
        'Prepare and serve breakfast and lunch following USDA guidelines',
        'Prepare modified-texture meals and follow student dietary plans',
        'Operate the point-of-sale system',
        'Clean and sanitize kitchen and serving areas',
      ],
      requirements: [
        'Food Handler card (or ability to obtain within 30 days)',
        'Ability to stand for long periods and lift up to 40 lbs',
      ],
      preferredQualifications: ['ServSafe Manager certification'],
    },
  },
  {
    name: 'Teacher of the Deaf and Hard of Hearing',
    jobCategory: 'Teacher',
    deactivated: true,
    templates: {
      description:
        '{{school}} is seeking a {{title}} to provide specialized instruction to students who are deaf or hard of hearing.',
      responsibilities: [
        'Provide itinerant and classroom-based instruction',
        'Monitor hearing technology and audiological needs',
        'Collaborate with interpreters and audiologists',
      ],
      requirements: [
        'Education Specialist credential: Deaf and Hard of Hearing',
        'Fluency in American Sign Language',
      ],
      preferredQualifications: ['Experience with cochlear implant users'],
    },
  },
];

export const JOB_BENEFIT_TEMPLATES: JobBenefitTemplateSeed[] = [
  {
    name: 'Full-Time Certificated Benefits',
    description:
      'Benefits for full-time credentialed staff: health coverage, STRS pension, retirement plans, paid leave and professional development.',
    items: [
      'Medical, dental and vision insurance for employee and dependents',
      'State Teachers Retirement System (STRS) pension',
      '403(b) and 457(b) retirement savings plans',
      '10 days of paid sick leave plus district holidays',
      '$1,500 annual professional development stipend',
      'Credential and license renewal reimbursement',
      'Employee assistance program (EAP)',
    ],
  },
  {
    name: 'Full-Time Classified Benefits',
    description:
      'Benefits for full-time classified staff: health coverage, PERS pension, paid leave, tuition reimbursement and life insurance.',
    items: [
      'Medical, dental and vision insurance',
      'Public Employees Retirement System (PERS) pension',
      'Paid holidays, vacation and sick leave',
      'Tuition reimbursement toward a teaching credential',
      'Life insurance and AD&D',
    ],
  },
  {
    name: 'Part-Time / Hourly Benefits',
    description:
      'Benefits for part-time and hourly staff: paid sick leave, a school-day schedule, paid training and wellness programs.',
    items: [
      'Paid sick leave accrual',
      'Flexible schedule aligned to the school day',
      'Paid training and CPR / First Aid certification',
      'Eligibility for district wellness programs',
    ],
  },
  {
    name: 'Contract Placement Benefits (Every Special Child)',
    description:
      'Benefits for contract placements through Every Special Child: weekly pay, day-one health coverage, 401(k) match and CEU support.',
    items: [
      'Weekly pay with direct deposit',
      'Medical, dental and vision insurance from day one',
      '401(k) with company match',
      'Paid time off and holidays',
      'Clinical supervision for CFs and new graduates',
      'CEU allowance and license reimbursement',
      'Referral bonus program',
    ],
  },
  {
    name: 'Summer Extended School Year (ESY) Benefits',
    description:
      'Pay details for the four-week summer Extended School Year session, including a paid planning day.',
    deactivated: true,
    items: [
      'Daily rate pay for the 4-week ESY session',
      'Paid planning day before the session starts',
    ],
  },
];
