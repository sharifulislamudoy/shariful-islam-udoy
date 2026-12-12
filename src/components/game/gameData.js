import * as THREE from 'three';

// All portfolio content shown inside the 3D game world.
// Each zone is one "level" the robot can walk into.

export const PROFILE = {
  name: 'Shariful Islam Udoy',
  role: 'Full Stack Developer',
  photo: '/udoy-image.jpg',
  email: 'sharifulislamudoy56@gmail.com',
  phone: '+880 19953 22033',
  phoneLink: 'tel:+8801995322033',
  location: 'Jurain, Dhaka, Bangladesh',
  resume: '/Full.pdf',
  socials: [
    { label: 'GitHub', url: 'https://github.com/sharifulislamudoy' },
    { label: 'LinkedIn', url: 'https://linkedin.com/in/shariful-islam-udoy' },
    { label: 'Facebook', url: 'https://facebook.com/sharifulislamudoy56' },
  ],
};

export const SKILLS = [
  {
    title: 'Frontend',
    color: '#38bdf8',
    items: ['HTML5', 'CSS3', 'JavaScript', 'TypeScript', 'React.js', 'Redux', 'Next.js', 'Tailwind CSS'],
  },
  {
    title: 'Backend',
    color: '#34d399',
    items: ['Node.js', 'Express.js', 'NestJS', 'RESTful APIs', 'Prisma ORM'],
  },
  { title: 'Database', color: '#a78bfa', items: ['MongoDB', 'PostgreSQL'] },
  { title: 'Tools', color: '#fb923c', items: ['Git', 'GitHub', 'VS Code'] },
  {
    title: 'Deployment',
    color: '#2dd4bf',
    items: ['Vercel', 'Netlify', 'Render', 'Firebase Hosting', 'Hostinger'],
  },
  {
    title: 'Integrations',
    color: '#f472b6',
    items: ['Firebase Auth', 'JWT', 'Socket.io', 'Stripe', 'Cloudinary', 'Framer Motion'],
  },
];

export const EXPERIENCE = [
  {
    title: 'Full Stack Developer',
    company: 'My Own Cricket Team',
    period: '2025 - Present',
    location: 'Dhaka, Bangladesh',
    type: 'Full-time',
    description:
      'Developing and maintaining web applications using React, Node.js, and MongoDB. Leading a team of 3 developers on client projects.',
    technologies: ['React', 'Node.js', 'MongoDB', 'TypeScript'],
  },
  {
    title: 'Frontend Developer',
    company: 'Digital Creations',
    period: '2022 - 2023',
    location: 'Remote',
    type: 'Contract',
    description:
      'Built responsive web applications and collaborated with UX designers to implement pixel-perfect designs.',
    technologies: ['React', 'Next.js', 'Tailwind CSS', 'Framer Motion'],
  },
  {
    title: 'Backend Developer',
    company: 'Data Systems Ltd.',
    period: '2021 - 2022',
    location: 'Dhaka, Bangladesh',
    type: 'Internship',
    description:
      'Developed RESTful APIs and database schemas. Worked on authentication systems and data processing.',
    technologies: ['Node.js', 'Express', 'MongoDB', 'JWT'],
  },
];

export const EDUCATION = [
  {
    degree: 'BSc in Mathematics',
    institution: 'Dhaka College',
    duration: '2022 - Present',
    description:
      'Applied Mathematics and Computational Methods: Advanced Calculus, Linear Algebra, Probability Theory and Numerical Analysis.',
  },
  {
    degree: 'Higher Secondary Certificate (HSC)',
    institution: 'R.K Chowdhury University & College',
    duration: '2019 - 2021',
    description: 'Science Group with focus on Physics, Chemistry and Higher Mathematics.',
  },
  {
    degree: 'Secondary School Certificate (SSC)',
    institution: 'Jurain Ashraf Master Adasha High School',
    duration: '2017 - 2019',
    description: 'Science Group with strong results in Mathematics and Computer Science.',
  },
];

export const ACHIEVEMENTS = [
  {
    title: 'Complete Web Development Course',
    organization: 'Programming Hero',
    year: '2025',
    link: 'https://drive.google.com/file/d/1Qa7Xyx-lOn6JfPmG5EzlyTYj9kzz64z9/view?usp=drive_link',
  },
  {
    title: 'Web Design and Development',
    organization: 'NSDA',
    year: '2025',
    link: 'https://drive.google.com/file/d/1pOIytWLfQ7KZLyiXvhNYGexRU9GHNz8V/view?usp=drive_link',
  },
  {
    title: 'Recommendation Letter',
    organization: 'Programming Hero',
    year: '2025',
    link: 'https://drive.google.com/file/d/1HK_2EhwGuGfiaNsKaC1twq-MVER1LW2v/view?usp=sharing',
  },
];

const RING_RADIUS = 26;

const BASE_ZONES = [
  { id: 'home', title: 'Welcome', tagline: 'Player one has entered the portfolio', color: '#22d3ee', shape: 'hologram' },
  { id: 'about', title: 'About Me', tagline: 'Who is behind the code', color: '#60a5fa', shape: 'crystal' },
  { id: 'skills', title: 'Skill Tree', tagline: 'Unlocked abilities and tech stack', color: '#34d399', shape: 'orbit' },
  { id: 'projects', title: 'Builds', tagline: 'Things I have shipped', color: '#f59e0b', shape: 'screens' },
  { id: 'experience', title: 'Quest Log', tagline: 'Work experience timeline', color: '#a78bfa', shape: 'pillars' },
  { id: 'education', title: 'Knowledge Base', tagline: 'Where I learned', color: '#f472b6', shape: 'book' },
  { id: 'achievements', title: 'Trophy Room', tagline: 'Certificates and recognition', color: '#facc15', shape: 'trophy' },
  { id: 'contact', title: 'Comms Tower', tagline: "Let's build something together", color: '#fb7185', shape: 'tower' },
];

// Levels sit on a ring around the spawn hub, in order, clockwise.
export const ZONES = BASE_ZONES.map((zone, index) => {
  const angle = -Math.PI / 2 + (index / BASE_ZONES.length) * Math.PI * 2;
  return {
    ...zone,
    level: index + 1,
    position: [Math.cos(angle) * RING_RADIUS, 0, Math.sin(angle) * RING_RADIUS],
  };
});

export const ZONE_RADIUS = 5;
export const WORLD_RADIUS = 54;

// Direction of the pink horizon glow behind the skyline. Level 1 sits towards -Z, so the opening shot looks straight at it.
export const MOON_DIR = new THREE.Vector3(0.35, 0.05, -1).normalize();
export const FOG_COLOR = '#0b1236';
