// ============================================================
//  RÉSUMÉ DATA — everything shown on the site (menu, book,
//  phone and envelope) comes from this file.
// ============================================================

export const profile = {
  name: 'João Paulo Gomes',
  role: 'Senior Software Engineer',
  location: 'Eindhoven, Netherlands',
  summary:
    'Software engineer with 20 years of experience, from e-commerce and banking in Brazil to platform engineering in the Netherlands. ' +
    'Today I work at Rabobank on a platform engineering team: we create standards and reduce the cognitive load of developers ' +
    'by providing a self-service platform. I also lead the Java chapter, organise the Server Side Chat meetup and write about software ' +
    'in English and Portuguese. I wrote my first lines of code in 2001, in a technical course I took alongside high school.',
};

// Leather menu → Experience ("main courses")
export const experience = [
  {
    role: 'Java Chapter Lead',
    company: 'Rabobank · Utrecht',
    period: '2025 — present',
    description:
      'Leading the Java chapter: sharing practices, aligning standards and helping engineers grow across teams.',
    highlights: ['Java', 'Leadership', 'Standards'],
  },
  {
    role: 'Senior Software Engineer · Platform Engineering',
    company: 'Rabobank (via WAES) · Hybrid',
    period: '2022 — present',
    description:
      'Platform engineering team building a self-service platform that sets standards and reduces the cognitive load of developers.',
    highlights: ['Platform Engineering', 'Kotlin', 'Java', 'Agile'],
  },
  {
    role: 'Backend Platforms Guild Leader',
    company: 'WAES · Eindhoven',
    period: '2023 — present',
    description: 'Leading the back-end guild: knowledge sharing, tech talks and best practices for back-end engineers.',
    highlights: ['Back-end', 'Community', 'OOP'],
  },
  {
    role: 'Software Engineering Specialist',
    company: 'Itaú Unibanco · São Paulo',
    period: '2020 — 2022',
    description: 'Specialist engineer at one of the largest banks in Latin America, designing and building cloud back-end services.',
    highlights: ['AWS', 'NoSQL', 'Agile'],
  },
  {
    role: 'Senior Systems Analyst',
    company: 'Itaú Unibanco · São Paulo',
    period: '2015 — 2020',
    description: 'Built and evolved back-end systems for internal and banking products, including serverless solutions on AWS.',
    highlights: ['AWS Lambda', 'Back-end', 'Agile'],
  },
  {
    role: 'Systems Analyst (Mid & Junior)',
    company: 'Itaú Unibanco · São Paulo',
    period: '2012 — 2015',
    description:
      'Developed web applications with C# and SQL Server for internal customers; requirement analysis, UML documentation and project management.',
    highlights: ['C#', 'SQL Server', 'UML'],
  },
  {
    role: 'Software Engineer',
    company: 'CI&T · Campinas',
    period: '2011 — 2012',
    description: 'Payment system for a major TV network, built with ASP.NET, C# and Oracle.',
    highlights: ['ASP.NET', 'C#', 'Oracle'],
  },
  {
    role: 'Programmer Analyst',
    company: 'Catmania · Campinas',
    period: '2007 — 2011',
    description:
      'E-commerce platform with ASP.NET, C#, JavaScript, jQuery and SQL Server, plus satellite sites for featured brands and SEO work.',
    highlights: ['ASP.NET', 'JavaScript', 'SEO'],
  },
];

// Leather menu → "dessert": education
export const education = [
  { course: 'MBA in Business Administration, Finance and Value Creation', school: 'PUCRS', period: '2020 — 2021' },
  { course: 'Specialization in Software Engineering', school: 'Unicamp — State University of Campinas', period: '2019' },
  { course: 'Systems Analysis (Technology degree)', school: 'UNIBTA University Center', period: '2008 — 2010' },
  { course: 'IT Technician — where I learned to code', school: 'ETE Rosa Perrone Scavone', period: '2001 — 2002' },
];

// Leather menu → "coffee": teaching, community and writing
export const community = [
  { title: 'Organizer · Server Side Chat meetup', place: 'Eindhoven', period: '2024 — present' },
  { title: 'SQL Specialist Instructor', place: 'Digital House Brasil · São Paulo', period: '2018 — 2020' },
  { title: 'Writing in English', place: 'medium.com/@johnowl', period: 'ongoing', link: 'https://medium.com/@johnowl' },
  { title: 'Writing in Portuguese', place: 'blog.johnowl.com', period: 'since 2016', link: 'https://blog.johnowl.com/' },
];

// Book → Projects
export const projects = [
  {
    name: 'Joomiz',
    year: 'Beta',
    description:
      '“Your platform team builds the golden path. Feature teams ship on it.” A deployment platform where platform teams define rules and ' +
      'building blocks, and feature teams describe their service in a joomiz.yaml file. Validate, plan and apply show every change before ' +
      'it happens, with secrets in a vault, per-team ownership and an audit trail.',
    tags: ['Platform Engineering', 'Golden paths', 'Developer Experience'],
    link: 'https://joomiz.com',
  },
  {
    name: 'Static Motors',
    year: '2026',
    description:
      'Used cars, zero servers: a 100% static car catalog with faceted filtering, counts, sorting and search over 100,000 listings, ' +
      'all running in the browser with Roaring bitmaps.',
    tags: ['JavaScript', 'Roaring bitmaps', 'Performance'],
    link: 'https://static-motors.johnowl.com',
  },
  {
    name: 'Owl Rules',
    year: '2019',
    description:
      'Rule engine with its own friendly boolean language, “Bule” (teapot, in Portuguese). Published on Maven Central and used at Itaú ' +
      'Unibanco as the engine behind a feature flag system.',
    tags: ['Kotlin', 'Rule engine', 'Feature flags'],
    link: 'https://github.com/johnowl/owl-rules',
  },
  {
    name: 'OAS Spring Boot Gateway',
    year: '2026',
    description:
      'Non-blocking API gateway on Spring Boot and Spring Cloud Gateway, driven by OpenAPI files, with Microsoft Entra ID login and a CLI that validates the OAS files.',
    tags: ['Java', 'Spring Cloud Gateway', 'OpenAPI'],
    link: 'https://github.com/johnowl/oas-spring-boot-gateway',
  },
  {
    name: 'OpenRewrite Research',
    year: '2026',
    description: 'Fixing real Spring vulnerabilities with OpenRewrite recipes, proven with JUnit tests.',
    tags: ['Kotlin', 'OpenRewrite', 'Security'],
    link: 'https://github.com/johnowl/open-rewrite-research',
  },
  {
    name: '3D Résumé',
    year: '2026',
    description: 'This website! A beachfront restaurant built with Three.js, where every item on the table tells part of my story.',
    tags: ['Three.js', 'WebGL', 'GLSL'],
    link: 'https://github.com/johnowl/joaogom.es',
  },
];

// Phone → Skills
export const skills = [
  { group: 'Languages', items: ['Java', 'Kotlin', 'C#', 'TypeScript', 'JavaScript', 'SQL', 'C'] },
  { group: 'Back-end & Platform', items: ['Feature Flags', 'Rule Engines', 'Spring Boot', 'Spring Cloud Gateway', 'Spring AI', 'OpenAPI', 'OpenRewrite', 'Platform Engineering', 'Developer Experience'] },
  { group: 'Cloud & Data', items: ['AWS', 'AWS Lambda', 'SQL Server', 'Oracle', 'NoSQL'] },
  { group: 'Practices', items: ['Back-end Development', 'OOP', 'Agile', 'Automated Testing', 'Software Architecture'] },
  { group: 'People', items: ['Chapter Lead', 'Guild Leader', 'Meetup Organizer', 'Teaching', 'Technical Writing'] },
];

// Envelope → Contact
export const contact = {
  email: '', // public contact e-mail (leave empty to hide)
  linkedin: 'https://www.linkedin.com/in/jpg01/',
  github: 'https://github.com/johnowl',
  medium: 'https://medium.com/@johnowl',
  blog: 'https://blog.johnowl.com/',
  cv: '', // link to a résumé PDF (leave empty to hide)
  message:
    'Thanks for stopping by! If you want to talk about platform engineering, Java, a role, or just chat about technology, ' +
    'drop me a line. I reply with the same care that goes into a good moqueca.',
};
