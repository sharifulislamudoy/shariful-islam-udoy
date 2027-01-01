import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  Award,
  Briefcase,
  Calendar,
  Code,
  Database,
  MapPin,
  Palette,
  TrendingUp,
} from 'lucide-react';

const experiences = [
  {
    id: 1,
    title: 'Full Stack Developer',
    company: 'My Own Cricket Team',
    period: '2025 - Present',
    location: 'Dhaka, Bangladesh',
    type: 'Full-time',
    description:
      'Developing and maintaining web applications using React, Node.js, and MongoDB. Leading a team of 3 developers on client projects.',
    technologies: ['React', 'Node.js', 'MongoDB', 'TypeScript'],
    icon: Code,
    achievements: [
      'Improved performance by 40%',
      'Led 5+ successful projects',
    ],
  },
  {
    id: 2,
    title: 'Frontend Developer',
    company: 'Digital Creations',
    period: '2022 - 2023',
    location: 'Remote',
    type: 'Contract',
    description:
      'Built responsive web applications and collaborated with UX designers to implement pixel-perfect designs.',
    technologies: ['React', 'Next.js', 'Tailwind CSS', 'Framer Motion'],
    icon: Palette,
    achievements: [
      'Delivered 10+ projects',
      '99% client satisfaction',
    ],
  },
  {
    id: 3,
    title: 'Backend Developer',
    company: 'Data Systems Ltd.',
    period: '2021 - 2022',
    location: 'Dhaka, Bangladesh',
    type: 'Internship',
    description:
      'Developed RESTful APIs and database schemas. Worked on authentication systems and data processing.',
    technologies: ['Node.js', 'Express', 'MongoDB', 'JWT'],
    icon: Database,
    achievements: [
      'Built 15+ APIs',
      'Reduced latency by 30%',
    ],
  },
];

const ExperienceHeader = () => (
  <div className="text-center">
    <h2 className="mb-4 text-4xl font-bold md:text-5xl">
      <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
        Experience
      </span>
    </h2>

    <div className="mx-auto h-1 w-24 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500" />

    <p className="mx-auto mt-4 max-w-2xl text-base text-gray-300 md:text-lg">
      My journey through various roles and technologies that shaped my
      development career
    </p>
  </div>
);

const ExperienceCard = ({ experience }) => {
  const Icon = experience.icon;

  return (
    <div className="group flex h-full flex-col glass rounded-2xl p-6 transition-colors duration-300 hover:border-blue-500/40 xl:p-6">
      <div className="mb-4 flex items-start gap-4">
        <div className="shrink-0 rounded-lg bg-gradient-to-r from-blue-500 to-cyan-500 p-2">
          <Icon className="text-white" size={20} />
        </div>

        <div>
          <h3 className="text-lg font-bold text-white transition-colors group-hover:text-blue-400">
            {experience.title}
          </h3>

          <p className="font-semibold text-cyan-400">
            {experience.company}
          </p>
        </div>
      </div>

      <div className="mb-4 flex-grow space-y-2 xl:space-y-4">
        <div className="flex items-center gap-2 text-gray-300">
          <Calendar className="shrink-0 text-blue-400" size={16} />
          <span className="text-sm">{experience.period}</span>
        </div>

        <div className="flex items-center gap-2 text-gray-300">
          <MapPin className="shrink-0 text-cyan-400" size={16} />
          <span className="text-sm">{experience.location}</span>
        </div>

        <div className="flex items-center gap-2 text-gray-300">
          <Briefcase className="shrink-0 text-blue-400" size={16} />
          <span className="text-sm">{experience.type}</span>
        </div>

        <p className="text-sm leading-relaxed text-gray-300">
          {experience.description}
        </p>

        <div className="space-y-2">
          {experience.achievements.map((achievement) => (
            <div key={achievement} className="flex items-start gap-2">
              <Award
                className="mt-0.5 shrink-0 text-green-400"
                size={14}
              />
              <span className="text-sm text-green-300">
                {/* Lead with the number: the metric stands out from the words. */}
                {achievement.split(/(\d+%|\d+\+)/).map((part, i) =>
                  /^\d/.test(part) ? (
                    <strong key={i} className="font-semibold text-white">
                      {part}
                    </strong>
                  ) : (
                    part
                  )
                )}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-gray-700/50 pt-4">
        <div className="flex flex-wrap gap-2">
          {experience.technologies.map((tech) => (
            <span
              key={tech}
              className="rounded-md border border-blue-500/20 bg-blue-500/10 px-2 py-1 text-xs text-blue-300"
            >
              {tech}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

const ExperienceFooter = () => (
  <div className="text-center">
    <div className="inline-flex max-w-full items-center gap-2 glass-2 rounded-full px-6 py-4">
      <TrendingUp className="shrink-0 text-cyan-400" size={20} />

      <span className="text-sm text-gray-300 md:text-base">
        Continuing to grow and learn new technologies
      </span>
    </div>
  </div>
);

const Experience = () => {
  const scrollSectionRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: scrollSectionRef,
    offset: ['start start', 'end end'],
  });

  /*
    Section height = 500vh
    Sticky viewport = 100vh
    মোট sticky scroll = 400vh

    0.00–0.25 = প্রথম card-এর জন্য 100vh scroll
    0.25–0.50 = দ্বিতীয় card-এর জন্য 100vh scroll
    0.50–0.75 = তৃতীয় card-এর জন্য 100vh scroll
    0.75–1.00 = তিনটি card দেখার জন্য আরও 100vh scroll
  */

  const firstY = useTransform(
    scrollYProgress,
    [0, 0.25],
    ['100vh', '0vh']
  );

  const firstOpacity = useTransform(
    scrollYProgress,
    // JS-computed: native ScrollTimeline mis-maps opacity on tall sections
    (v) => Math.min(1, Math.max(0, (v - 0) / (0.08 - 0)))
  );

  const secondY = useTransform(
    scrollYProgress,
    [0.25, 0.5],
    ['100vh', '0vh']
  );

  const secondOpacity = useTransform(
    scrollYProgress,
    // JS-computed: native ScrollTimeline mis-maps opacity on tall sections
    (v) => Math.min(1, Math.max(0, (v - 0.25) / (0.33 - 0.25)))
  );

  const thirdY = useTransform(
    scrollYProgress,
    [0.5, 0.75],
    ['100vh', '0vh']
  );

  const thirdOpacity = useTransform(
    scrollYProgress,
    // JS-computed: native ScrollTimeline mis-maps opacity on tall sections
    (v) => Math.min(1, Math.max(0, (v - 0.5) / (0.58 - 0.5)))
  );

  const cardAnimations = [
    { y: firstY, opacity: firstOpacity },
    { y: secondY, opacity: secondOpacity },
    { y: thirdY, opacity: thirdOpacity },
  ];

  return (
    <div id="experience">
      <style>{`
        .experience-stacked {
          display: block;
        }

        .experience-scroll {
          display: none;
        }

        @media (min-width: 1024px) and (min-height: 820px) {
          .experience-stacked {
            display: none;
          }

          .experience-scroll {
            display: block;
          }
        }
      `}</style>

      {/* Mobile ও কম উচ্চতার screen */}
      <section className="experience-stacked bg-gradient-to-br from-gray-950/30 via-transparent to-gray-950/30 py-20">
        <div className="site-container [&>*]:mx-auto [&>*]:max-w-3xl">
          <ExperienceHeader />

          <div className="mt-12">
            {experiences.map((experience) => (
              <div
                key={experience.id}
                className="flex min-h-[100svh] items-center py-10"
              >
                <motion.div
                  className="w-full"
                  initial={{ opacity: 0, y: 100 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.35 }}
                  transition={{
                    duration: 0.65,
                    ease: 'easeOut',
                  }}
                >
                  <ExperienceCard experience={experience} />
                </motion.div>
              </div>
            ))}
          </div>

          <ExperienceFooter />
        </div>
      </section>

      {/* Desktop sticky scroll */}
      <section
        ref={scrollSectionRef}
        className="experience-scroll relative h-[500vh] bg-gradient-to-br from-gray-950/30 via-transparent to-gray-950/30"
      >
        <div className="sticky top-0 flex h-screen items-center overflow-hidden pt-20 pb-6">
          <div className="site-container">
            <ExperienceHeader />

            <div className="mt-8 grid grid-cols-3 items-stretch gap-6 xl:gap-6">
              {experiences.map((experience, index) => (
                <motion.div
                  key={experience.id}
                  style={{ ...cardAnimations[index], willChange: 'transform, opacity' }}
                  className="h-full"
                >
                  <ExperienceCard experience={experience} />
                </motion.div>
              ))}
            </div>

            <div className="mt-8">
              <ExperienceFooter />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Experience;