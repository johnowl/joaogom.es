// ============================================================
//  YOUR RÉSUMÉ — edit this file with your real data.
//  Everything shown on the site (menu, book, phone and
//  envelope) comes from here.
//  NOTE: roles, companies, projects and links below are
//  placeholders — replace them with your own.
// ============================================================

export const profile = {
  name: 'João Paulo Gomes',
  role: 'Software Engineer',
  location: 'Brazil',
  summary:
    'Software engineer with 10+ years of experience building digital products end to end — from back-end to front-end. ' +
    'I care about clean architecture, good conversations and turning complex ideas into simple experiences.',
};

// Leather menu → Experience
export const experience = [
  {
    role: 'Tech Lead',
    company: 'Current Company',
    period: '2022 — present',
    description:
      'Technical leadership of an 8-person squad, microservices architecture design and mentoring of the team.',
    highlights: ['Kotlin', 'AWS', 'Architecture'],
  },
  {
    role: 'Senior Software Engineer',
    company: 'Example Fintech',
    period: '2019 — 2022',
    description:
      'Built the payments platform that processes millions of transactions per month, with a strong focus on resilience.',
    highlights: ['Java', 'Kafka', 'PostgreSQL'],
  },
  {
    role: 'Full Stack Developer',
    company: 'Digital Agency',
    period: '2016 — 2019',
    description: 'Websites and apps for major brands, from prototype to production.',
    highlights: ['React', 'Node.js', 'UX'],
  },
  {
    role: 'Software Development Intern',
    company: 'Example Startup',
    period: '2014 — 2016',
    description: 'First steps: REST APIs, automated tests and a lot of curiosity.',
    highlights: ['Python', 'SQL'],
  },
];

export const education = [
  { course: 'B.Sc. in Computer Science', school: 'Example University', period: '2012 — 2016' },
];

// Book → Projects
export const projects = [
  {
    name: 'Payments Platform',
    year: '2021',
    description:
      'Event-driven distributed system for payment processing with high availability (99.99%).',
    tags: ['Kotlin', 'Kafka', 'Kubernetes'],
    link: '#',
  },
  {
    name: '3D Résumé',
    year: '2026',
    description: 'This website! A beachfront restaurant built with Three.js, where every item on the table tells part of my story.',
    tags: ['Three.js', 'WebGL', 'GLSL'],
    link: 'https://joaogom.es',
  },
  {
    name: 'Delivery App',
    year: '2019',
    description: 'Mobile app with real-time tracking and over 100k downloads.',
    tags: ['React Native', 'GraphQL'],
    link: '#',
  },
  {
    name: 'Open Source',
    year: '2018 — present',
    description: 'Contributions to testing libraries and developer tooling.',
    tags: ['TypeScript', 'CI/CD'],
    link: '#',
  },
];

// Phone → Skills
export const skills = [
  { group: 'Languages', items: [['Kotlin', 95], ['Java', 90], ['TypeScript', 85], ['Python', 70]] },
  { group: 'Front-end', items: [['React', 85], ['Three.js', 75], ['CSS', 80]] },
  { group: 'Back-end & Cloud', items: [['Spring', 90], ['AWS', 85], ['Kafka', 80], ['Kubernetes', 70]] },
  { group: 'Soft skills', items: [['Leadership', 85], ['Communication', 90], ['Mentoring', 85]] },
];

// Envelope → Contact
export const contact = {
  email: 'you@example.com',
  linkedin: 'https://www.linkedin.com/in/your-profile',
  github: 'https://github.com/your-username',
  cv: '#', // link to your résumé PDF
  message:
    'Thanks for stopping by! If you want to talk about a project, a role, or just chat about technology, ' +
    'drop me a line. I reply with the same care that goes into a good moqueca.',
};
