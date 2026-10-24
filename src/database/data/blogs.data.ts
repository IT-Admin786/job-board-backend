import { BlogCommentStatusEnum, BlogStatusEnum } from '@/blog/types';

export type BlogCommentSeed = {
  email: string;
  phone: string;
  comment: string;
  status: BlogCommentStatusEnum;
  likeCount: number;
  daysAfterPublish: number;
  replies?: Omit<BlogCommentSeed, 'replies'>[];
};

export type BlogContentImageSeed = {
  fileName: string;
  altText: string;
  fileSize: number;
};

export type BlogSeed = {
  title: string;
  excerpt: string;
  // Paragraphs and sections rendered into the HTML content; a contentImage,
  // if any, is placed after the first section.
  sections: { heading?: string; paragraphs: string[]; list?: string[] }[];
  jobCategory: string;
  tags: string[];
  metaKeywords: string;
  status: BlogStatusEnum;
  // Days before the seed run the blog was published; ignored for drafts.
  publishedDaysAgo: number;
  likeCount: number;
  contentImage?: BlogContentImageSeed;
  comments?: BlogCommentSeed[];
};

export const BLOG_TAGS = [
  'Autism',
  'ADHD',
  'Dyslexia',
  'Inclusive Classroom',
  'IEP',
  'Classroom Strategies',
  'Career Advice',
  'Interview Tips',
  'Professional Development',
  'Parent Partnership',
  'Mental Health',
  'Assistive Technology',
  'Behavior Support',
  'School Nursing',
  'Self-Care',
];

export const BLOGS: BlogSeed[] = [
  {
    title:
      '7 Practical Strategies for Supporting Autistic Students in a General Classroom',
    excerpt:
      'Small, predictable changes to routines, language and the physical space can make a general education classroom far more accessible for autistic learners.',
    jobCategory: 'Teacher',
    tags: ['Autism', 'Inclusive Classroom', 'Classroom Strategies'],
    metaKeywords:
      'autism classroom strategies, inclusive teaching, autistic students, general education',
    status: BlogStatusEnum.PUBLISHED,
    publishedDaysAgo: 4,
    likeCount: 86,
    contentImage: {
      fileName: 'visual-schedule-classroom.jpg',
      altText: 'Visual daily schedule pinned beside a classroom whiteboard',
      fileSize: 284512,
    },
    sections: [
      {
        paragraphs: [
          'Most autistic students spend the majority of their school day in general education classrooms. That means the strategies that help them most are rarely specialist techniques — they are everyday teaching habits applied a little more deliberately.',
          'Below are seven approaches our partner schools report as the most effective, and the easiest to sustain across a busy school year.',
        ],
      },
      {
        heading: 'Make the day predictable',
        paragraphs: [
          'A visual schedule posted at eye level, reviewed every morning, removes a large share of the uncertainty that drives anxiety. When something changes — an assembly, a substitute, a fire drill — flag it on the schedule as early as you can.',
        ],
        list: [
          'Use pictures or icons alongside words for younger students.',
          'Cross off or flip activities as they finish.',
          'Give a two-minute warning before every transition.',
        ],
      },
      {
        heading: 'Say exactly what you mean',
        paragraphs: [
          'Idioms and indirect requests ("Shall we tidy up?") can be genuinely confusing. Short, literal instructions delivered one step at a time are clearer for everyone in the room, not only autistic students.',
        ],
      },
      {
        heading: 'Offer a regulated space, not a punishment',
        paragraphs: [
          'A quiet corner with headphones, a beanbag or fidget tools gives students somewhere to reset before they reach overload. Frame it as a tool anyone can use, and never as a consequence.',
          'Finally, talk to the student and their family. They are the experts on what helps, and a five-minute conversation in September can save weeks of trial and error.',
        ],
      },
    ],
    comments: [
      {
        email: 'maria.gonzalez@lincolnusd.org',
        phone: '5125550142',
        comment:
          'The two-minute transition warning has been a game changer in my 3rd grade room. Thank you for putting this together so clearly.',
        status: BlogCommentStatusEnum.APPROVED,
        likeCount: 14,
        daysAfterPublish: 0,
        replies: [
          {
            email: 'd.okafor@gmail.com',
            phone: '5125550178',
            comment:
              'Same here! I also started using a sand timer on the desk for students who prefer something visual.',
            status: BlogCommentStatusEnum.APPROVED,
            likeCount: 6,
            daysAfterPublish: 1,
          },
        ],
      },
      {
        email: 'jpatel.parent@outlook.com',
        phone: '4085550119',
        comment:
          'As a parent of an autistic 10 year old, the point about talking to families first is so important. We have so much context to share.',
        status: BlogCommentStatusEnum.APPROVED,
        likeCount: 21,
        daysAfterPublish: 2,
      },
      {
        email: 'chris.w.teach@yahoo.com',
        phone: '3035550164',
        comment:
          'Do you have any recommendations for visual schedule templates for middle school?',
        status: BlogCommentStatusEnum.PENDING,
        likeCount: 0,
        daysAfterPublish: 3,
      },
    ],
  },
  {
    title: 'How to Write an IEP Goal That Actually Measures Progress',
    excerpt:
      'Vague IEP goals make progress impossible to track. Here is a simple framework for writing goals that are specific, measurable and meaningful to the student.',
    jobCategory: 'Teacher',
    tags: ['IEP', 'Professional Development'],
    metaKeywords:
      'IEP goals, SMART goals special education, measurable IEP goals, progress monitoring',
    status: BlogStatusEnum.PUBLISHED,
    publishedDaysAgo: 11,
    likeCount: 64,
    sections: [
      {
        paragraphs: [
          '"Will improve reading skills" is one of the most common IEP goals — and one of the least useful. Without a baseline, a condition and a target, nobody can say at the annual review whether the student actually made progress.',
        ],
      },
      {
        heading: 'Start with a clear baseline',
        paragraphs: [
          'Every strong goal begins with what the student can do today, stated in numbers. For example: "Given a grade-level passage, Jordan currently reads 42 words correct per minute."',
        ],
      },
      {
        heading: 'Use the condition – behavior – criterion pattern',
        paragraphs: [
          'Describe the conditions under which the skill is measured, the observable behavior, and the level of mastery expected by the end of the IEP period.',
        ],
        list: [
          'Condition: "Given a 2nd grade reading passage…"',
          'Behavior: "…Jordan will read aloud…"',
          'Criterion: "…at 70 words correct per minute in 4 of 5 weekly probes."',
        ],
      },
      {
        heading: 'Plan how you will collect data',
        paragraphs: [
          'Decide up front who measures the goal, how often, and where the data lives. A goal that is never measured between annual reviews is just a wish.',
        ],
      },
    ],
    comments: [
      {
        email: 'sarah.lindqvist@k12.wa.us',
        phone: '2065550133',
        comment:
          'Sharing this with our new special education teachers. The condition – behavior – criterion breakdown is exactly what they need.',
        status: BlogCommentStatusEnum.APPROVED,
        likeCount: 9,
        daysAfterPublish: 1,
      },
      {
        email: 'tom.becker@hotmail.com',
        phone: '6145550107',
        comment:
          'Would love a follow-up on writing goals for social-emotional skills, those are much harder to quantify.',
        status: BlogCommentStatusEnum.APPROVED,
        likeCount: 12,
        daysAfterPublish: 4,
      },
    ],
  },
  {
    title: 'Paraprofessional Interview Questions (and How to Answer Them)',
    excerpt:
      'Preparing for a paraprofessional or instructional aide interview? These are the questions hiring teams ask most often, with tips for strong answers.',
    jobCategory: 'Paraprofessional / Aide',
    tags: ['Interview Tips', 'Career Advice'],
    metaKeywords:
      'paraprofessional interview questions, teacher aide interview, instructional assistant job',
    status: BlogStatusEnum.PUBLISHED,
    publishedDaysAgo: 2,
    likeCount: 112,
    sections: [
      {
        paragraphs: [
          'Paraprofessionals are some of the most in-demand roles in special education right now. Schools are hiring, but interview panels still want to see that you understand the job — and that you will be a calm, reliable presence for students.',
        ],
      },
      {
        heading: '"How would you handle a student who refuses to work?"',
        paragraphs: [
          "Panels want to hear that you stay calm, follow the teacher's behavior plan, and look for the reason behind the refusal. Mention offering choices, breaking the task down, and communicating with the lead teacher afterwards.",
        ],
      },
      {
        heading:
          '"How do you support a student without doing the work for them?"',
        paragraphs: [
          'Talk about prompting hierarchies — starting with the least support needed and fading it over time. Independence is the goal, and showing you understand that sets you apart.',
        ],
      },
      {
        heading: 'Questions to ask the panel',
        paragraphs: ['Always prepare two or three of your own questions.'],
        list: [
          'Will I be assigned to one student or a whole classroom?',
          'What training is provided for behavior support or de-escalation?',
          'How do paraprofessionals and teachers communicate during the day?',
        ],
      },
    ],
    comments: [
      {
        email: 'aaliyah.r.jones@gmail.com',
        phone: '7045550191',
        comment:
          'I had my interview yesterday and they asked the refusal question almost word for word. Got the job! 🎉',
        status: BlogCommentStatusEnum.APPROVED,
        likeCount: 31,
        daysAfterPublish: 1,
        replies: [
          {
            email: 'kevin.tran88@gmail.com',
            phone: '7045550126',
            comment: 'Congratulations! That is great news.',
            status: BlogCommentStatusEnum.APPROVED,
            likeCount: 4,
            daysAfterPublish: 1,
          },
        ],
      },
      {
        email: 'win-free-gift@promo-deals.biz',
        phone: '9995550100',
        comment: 'Earn $500 a day from home!!! Click my profile now',
        status: BlogCommentStatusEnum.REJECTED,
        likeCount: 0,
        daysAfterPublish: 1,
      },
    ],
  },
  {
    title:
      'A Day in the Life of a School Nurse Serving Medically Complex Students',
    excerpt:
      'From G-tube feedings to seizure action plans, school nurses keep medically complex students safe and learning. One nurse walks us through a typical day.',
    jobCategory: 'Nursing / Health',
    tags: ['School Nursing', 'Career Advice'],
    metaKeywords:
      'school nurse jobs, medically complex students, school health services, seizure action plan',
    status: BlogStatusEnum.PUBLISHED,
    publishedDaysAgo: 19,
    likeCount: 47,
    contentImage: {
      fileName: 'school-nurse-office.jpg',
      altText: 'School nurse reviewing a student health plan at her desk',
      fileSize: 312840,
    },
    sections: [
      {
        paragraphs: [
          'Linda has worked as a school nurse in a K–8 district for nine years. Her caseload includes students with diabetes, epilepsy, feeding tubes and severe allergies — alongside the scraped knees and stomach aches of 600 other children.',
        ],
      },
      {
        heading: '7:30 a.m. — Before the bell',
        paragraphs: [
          'The day starts by checking the medication log and confirming any changes parents sent overnight. "If a seizure plan changed on Sunday, every adult who works with that child needs to know before first period."',
        ],
      },
      {
        heading: 'Midday — Scheduled care',
        paragraphs: [
          'Lunchtime brings blood glucose checks, insulin dosing and a G-tube feeding. Linda trains and supervises the paraprofessionals who help, so care continues smoothly on field trips and in classrooms.',
        ],
      },
      {
        heading: 'Why she stays',
        paragraphs: [
          '"These students are in school, with their friends, learning — because the health side is handled. That is the whole job, and it never gets old."',
        ],
      },
    ],
    comments: [
      {
        email: 'rn.megan.foster@gmail.com',
        phone: '9195550158',
        comment:
          'Transitioning from hospital nursing to school nursing next month. This was really reassuring to read.',
        status: BlogCommentStatusEnum.APPROVED,
        likeCount: 8,
        daysAfterPublish: 3,
      },
    ],
  },
  {
    title: 'Understanding ADHD in the Classroom: Beyond "Can\'t Sit Still"',
    excerpt:
      'ADHD affects attention, working memory and emotional regulation — not just activity level. Understanding the full picture helps teachers respond with the right supports.',
    jobCategory: 'Teacher',
    tags: ['ADHD', 'Classroom Strategies', 'Behavior Support'],
    metaKeywords:
      'ADHD classroom strategies, executive function, working memory, students with ADHD',
    status: BlogStatusEnum.PUBLISHED,
    publishedDaysAgo: 27,
    likeCount: 73,
    sections: [
      {
        paragraphs: [
          'When people picture ADHD, they usually picture a child who cannot stay in their seat. But many students with ADHD — especially girls — present as quiet, disorganized or "daydreamy", and are missed for years.',
        ],
      },
      {
        heading: 'Executive function is the real challenge',
        paragraphs: [
          'Planning, starting tasks, holding instructions in mind and managing time are all executive functions. Students with ADHD often know what to do; they struggle to make themselves do it at the right moment.',
        ],
        list: [
          'Post multi-step instructions in writing as well as saying them.',
          'Break long assignments into checkpoints with their own due dates.',
          'Use timers to make time visible.',
        ],
      },
      {
        heading: 'Movement can help focus',
        paragraphs: [
          'Standing desks, errands to the office, or a resistance band on a chair leg let students move without disrupting others. For many, a little movement makes sustained attention possible.',
        ],
      },
    ],
    comments: [
      {
        email: 'emily.hart.teacher@gmail.com',
        phone: '6155550183',
        comment:
          "The point about girls presenting differently is so true. I was one of them and wasn't diagnosed until college.",
        status: BlogCommentStatusEnum.APPROVED,
        likeCount: 17,
        daysAfterPublish: 2,
      },
      {
        email: 'r.mendoza.counselor@gmail.com',
        phone: '2105550147',
        comment:
          'Great article. I would add that praising effort and progress, not just results, goes a long way for these kids.',
        status: BlogCommentStatusEnum.PENDING,
        likeCount: 0,
        daysAfterPublish: 5,
      },
    ],
  },
  {
    title:
      'Building Strong Partnerships Between School Counselors and Families',
    excerpt:
      'Families of students with disabilities often feel like visitors in school meetings. Counselors can change that with a few intentional habits.',
    jobCategory: 'Counselor',
    tags: ['Parent Partnership', 'Mental Health', 'IEP'],
    metaKeywords:
      'school counselor family engagement, parent partnership special education, IEP meetings',
    status: BlogStatusEnum.PUBLISHED,
    publishedDaysAgo: 35,
    likeCount: 38,
    sections: [
      {
        paragraphs: [
          'For many families, the first time they hear from school is when something has gone wrong. School counselors are uniquely placed to flip that pattern and build trust before it is needed.',
        ],
      },
      {
        heading: 'Lead with something positive',
        paragraphs: [
          'A short email or call sharing a genuine success — however small — makes the next difficult conversation far easier. Aim for a positive contact with every family on your caseload in the first month.',
        ],
      },
      {
        heading: 'Prepare families for meetings',
        paragraphs: [
          "Send the agenda and any draft documents a few days ahead, and invite families to bring their own questions. Nobody should see their child's evaluation results for the first time in a room of eight professionals.",
        ],
      },
    ],
  },
  {
    title:
      'Assistive Technology Tools Every Special Education Team Should Know',
    excerpt:
      'Text-to-speech, AAC apps and digital graphic organizers can unlock access to the curriculum. Here are the tools our district IT teams support most.',
    jobCategory: 'IT / Technology',
    tags: ['Assistive Technology', 'Dyslexia', 'Inclusive Classroom'],
    metaKeywords:
      'assistive technology special education, AAC apps, text to speech students, school IT',
    status: BlogStatusEnum.PUBLISHED,
    publishedDaysAgo: 8,
    likeCount: 55,
    contentImage: {
      fileName: 'student-tablet-aac.jpg',
      altText: 'Student using a communication app on a tablet with a teacher',
      fileSize: 268004,
    },
    sections: [
      {
        paragraphs: [
          'Assistive technology works best when the classroom team, families and district IT staff plan it together. A device that never gets charged, updated or connected to the school network will not help anyone.',
        ],
      },
      {
        heading: 'Tools worth knowing',
        paragraphs: [
          'These categories cover most of the requests our technology teams receive:',
        ],
        list: [
          'Text-to-speech readers for students with dyslexia or low vision.',
          'Speech-to-text dictation for students who struggle with handwriting.',
          'AAC (augmentative and alternative communication) apps for non-speaking students.',
          'Digital graphic organizers and note-taking tools for executive function support.',
        ],
      },
      {
        heading: 'What IT teams can do',
        paragraphs: [
          'Pre-approve common accessibility apps, include AT devices in the regular imaging and update cycle, and make sure substitutes know how to log students in. Small operational details decide whether AT is actually used.',
        ],
      },
    ],
    comments: [
      {
        email: 'b.nakamura@district12.org',
        phone: '5035550112',
        comment:
          'As a district tech coordinator, the point about including AT in the update cycle cannot be overstated.',
        status: BlogCommentStatusEnum.APPROVED,
        likeCount: 5,
        daysAfterPublish: 2,
      },
    ],
  },
  {
    title: 'Preventing Burnout: Self-Care Habits for Special Education Staff',
    excerpt:
      'Special education is rewarding and demanding in equal measure. These sustainable habits help teachers, aides and therapists stay in the profession they love.',
    jobCategory: 'Paraprofessional / Aide',
    tags: ['Self-Care', 'Mental Health', 'Professional Development'],
    metaKeywords:
      'teacher burnout, special education self care, educator wellbeing, teacher retention',
    status: BlogStatusEnum.PUBLISHED,
    publishedDaysAgo: 46,
    likeCount: 129,
    sections: [
      {
        paragraphs: [
          'Special education roles have some of the highest turnover in schools. Paperwork, behavior incidents and the emotional weight of the work all add up — but burnout is not inevitable.',
        ],
      },
      {
        heading: 'Protect a real lunch break',
        paragraphs: [
          'Twenty minutes away from students and screens, ideally with colleagues, is one of the most effective habits staff report. Treat it as part of your job, not a reward for finishing your work.',
        ],
      },
      {
        heading: 'Separate what you can and cannot control',
        paragraphs: [
          "You cannot control a student's home situation or the district budget. You can control how you prepare, who you ask for help, and when you stop working for the evening.",
        ],
        list: [
          'Pick a hard stop time for email.',
          'Batch paperwork into scheduled blocks.',
          'Debrief difficult incidents with a trusted colleague.',
        ],
      },
    ],
    comments: [
      {
        email: 'jordan.ellis.sped@gmail.com',
        phone: '3125550175',
        comment:
          'Year 12 in special education here. The hard stop for email saved my mental health.',
        status: BlogCommentStatusEnum.APPROVED,
        likeCount: 26,
        daysAfterPublish: 1,
      },
      {
        email: 'priya.s.ot@gmail.com',
        phone: '7325550139',
        comment:
          'This applies to related service providers too — OTs and SLPs carry huge caseloads.',
        status: BlogCommentStatusEnum.APPROVED,
        likeCount: 11,
        daysAfterPublish: 6,
      },
    ],
  },
  {
    title: 'Creating Sensory-Friendly School Cafeterias',
    excerpt:
      'Noise, smells and crowds make lunchtime overwhelming for many students. Food service teams can make simple changes that help everyone eat in peace.',
    jobCategory: 'Food Service',
    tags: ['Autism', 'Inclusive Classroom'],
    metaKeywords:
      'sensory friendly cafeteria, school food service, autism lunchtime, inclusive schools',
    status: BlogStatusEnum.PUBLISHED,
    publishedDaysAgo: 15,
    likeCount: 29,
    sections: [
      {
        paragraphs: [
          'For students with sensory processing differences, the cafeteria can be the hardest part of the school day. Food service staff are often the first to notice who is struggling.',
        ],
      },
      {
        heading: 'Simple changes that help',
        paragraphs: ['None of these require new budget or equipment:'],
        list: [
          'Offer a quieter seating area away from the serving line.',
          'Post the weekly menu with photos so students can plan ahead.',
          'Let students who need it go through the line a few minutes early.',
        ],
      },
    ],
  },
  {
    title: 'What Principals Look for When Hiring Special Education Teachers',
    excerpt:
      'We asked school leaders what makes a special education candidate stand out. Their answers go well beyond certification.',
    jobCategory: 'Management',
    tags: ['Career Advice', 'Interview Tips'],
    metaKeywords:
      'hiring special education teachers, principal interview, special education jobs',
    status: BlogStatusEnum.DRAFT,
    publishedDaysAgo: 0,
    likeCount: 0,
    sections: [
      {
        paragraphs: [
          'Certification gets you the interview. What gets you the job, according to the principals we spoke with, is evidence that you can collaborate, communicate with families and stay steady under pressure.',
        ],
      },
      {
        heading: 'Collaboration over solo heroics',
        paragraphs: [
          'Special education teachers coordinate with general educators, therapists, aides and families every day. Candidates who give concrete examples of co-teaching or team problem-solving stand out.',
        ],
      },
    ],
  },
  {
    title: 'Dyslexia Screening: What Every Elementary Teacher Should Know',
    excerpt:
      'Early screening identifies reading difficulties before students fall behind. Here is what the research says and how screeners fit into your classroom.',
    jobCategory: 'Teacher',
    tags: ['Dyslexia', 'Classroom Strategies'],
    metaKeywords:
      'dyslexia screening, early reading intervention, elementary reading, structured literacy',
    status: BlogStatusEnum.ARCHIVED,
    publishedDaysAgo: 210,
    likeCount: 41,
    sections: [
      {
        paragraphs: [
          'Most states now require universal dyslexia screening in the early grades. Screeners do not diagnose dyslexia — they flag students who need a closer look and early, structured literacy support.',
        ],
      },
      {
        heading: 'After the screener',
        paragraphs: [
          'A flagged result should lead to targeted intervention and progress monitoring, and a conversation with families. Waiting to "see if they catch up" costs students valuable time.',
        ],
      },
    ],
  },
];
