import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  GraduationCap,
  Calendar,
  MapPin,
  Award,
  BookOpen,
} from 'lucide-react';

const educationData = [
  {
    degree: 'Bachelor of Science in Mathematics',
    institution: 'Dhaka College',
    duration: '2022 - Present',
    location: 'Dhaka, Bangladesh',
    description:
      'Specializing in Applied Mathematics and Computational Methods. Relevant coursework includes Advanced Calculus, Linear Algebra, Probability Theory, and Numerical Analysis.',
    icon: GraduationCap,
    color: 'from-blue-500 to-cyan-500',
  },
  {
    degree: 'Higher Secondary Certificate (HSC)',
    institution: 'R.K Chowdhury University & College',
    duration: '2019 - 2021',
    location: 'Dhaka, Bangladesh',
    description:
      'Science Group with focus on Physics, Chemistry, and Higher Mathematics. Achieved perfect GPA with distinction in Mathematics.',
    icon: Award,
    color: 'from-purple-500 to-pink-500',
  },
  {
    degree: 'Secondary School Certificate (SSC)',
    institution: 'Jurain Ashraf Master Adasha High School',
    duration: '2017 - 2019',
    location: 'Dhaka, Bangladesh',
    description:
      'Science Group with outstanding performance in Mathematics and Computer Science. Received General Scholarship for academic excellence.',
    icon: BookOpen,
    color: 'from-green-500 to-emerald-500',
  },
];

const EducationHeader = () => (
  <div className="text-center">
    <h2 className="mb-3 text-4xl font-bold md:text-5xl">
      <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
        Education
      </span>
    </h2>

    <div className="mx-auto h-1 w-24 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500" />

    <p className="mx-auto mt-4 max-w-2xl text-base text-gray-300 md:text-lg">
      My academic journey and continuous learning path in the field of
      Mathematics and Computer Science.
    </p>
  </div>
);

const EducationCard = ({ edu }) => {
  const Icon = edu.icon;

  return (
    <div className="group relative h-full overflow-hidden rounded-xl border border-gray-700 bg-gray-800/50 p-5 transition-colors duration-300 hover:border-blue-500/40 xl:p-6">
      <div
        className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${edu.color} opacity-5 transition-opacity duration-300 group-hover:opacity-10`}
      />

      <div className="relative z-10">
        <div
          className={`mb-4 flex h-14 w-14 items-center justify-center rounded-lg bg-gradient-to-r ${edu.color} transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3`}
        >
          <Icon className="text-white" size={28} />
        </div>

        <h3 className="mb-2 text-xl font-bold text-white">
          {edu.degree}
        </h3>

        <p className="mb-4 font-semibold text-blue-400">
          {edu.institution}
        </p>

        <div className="mb-4 space-y-3">
          <div className="flex items-center gap-2 text-gray-300">
            <Calendar
              size={16}
              className="shrink-0 text-cyan-400"
            />
            <span className="text-sm">{edu.duration}</span>
          </div>

          <div className="flex items-center gap-2 text-gray-300">
            <MapPin
              size={16}
              className="shrink-0 text-blue-400"
            />
            <span className="text-sm">{edu.location}</span>
          </div>
        </div>

        <p className="text-sm leading-relaxed text-gray-400">
          {edu.description}
        </p>
      </div>
    </div>
  );
};

const Education = () => {
  const scrollSectionRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: scrollSectionRef,
    offset: ['start start', 'end end'],
  });

  /*
    Section height: 500vh
    Sticky অংশে scroll করার জায়গা: 400vh

    0–25%   → প্রথম card ডান থেকে বাম slot-এ
    25–50%  → দ্বিতীয় card ডান থেকে মাঝের slot-এ
    50–75%  → তৃতীয় card ডান থেকে ডান slot-এ
    75–100% → তিনটি card একসঙ্গে দেখা যাবে
  */

  const firstX = useTransform(
    scrollYProgress,
    [0, 0.25],
    ['100vw', '0vw']
  );
  const firstOpacity = useTransform(
    scrollYProgress,
    // JS-computed: native ScrollTimeline mis-maps opacity on tall sections
    (v) => Math.min(1, Math.max(0, (v - 0) / (0.06 - 0)))
  );

  const secondX = useTransform(
    scrollYProgress,
    [0.25, 0.5],
    ['100vw', '0vw']
  );
  const secondOpacity = useTransform(
    scrollYProgress,
    // JS-computed: native ScrollTimeline mis-maps opacity on tall sections
    (v) => Math.min(1, Math.max(0, (v - 0.25) / (0.31 - 0.25)))
  );

  const thirdX = useTransform(
    scrollYProgress,
    [0.5, 0.75],
    ['100vw', '0vw']
  );
  const thirdOpacity = useTransform(
    scrollYProgress,
    // JS-computed: native ScrollTimeline mis-maps opacity on tall sections
    (v) => Math.min(1, Math.max(0, (v - 0.5) / (0.56 - 0.5)))
  );

  const cardAnimations = [
    { x: firstX, opacity: firstOpacity },
    { x: secondX, opacity: secondOpacity },
    { x: thirdX, opacity: thirdOpacity },
  ];

  return (
    <div id="education">
      <style>{`
        .education-stacked {
          display: block;
        }

        .education-scroll {
          display: none;
        }

        @media (min-width: 1024px) and (min-height: 680px) {
          .education-stacked {
            display: none;
          }

          .education-scroll {
            display: block;
          }
        }
      `}</style>

      {/* Mobile এবং কম উচ্চতার screen */}
      <section className="education-stacked overflow-x-hidden bg-gradient-to-br from-gray-950/30 via-transparent to-gray-950/30 py-20">
        <div className="site-container [&>*]:mx-auto [&>*]:max-w-3xl">
          <EducationHeader />

          <div className="mt-10">
            {educationData.map((edu) => (
              <div
                key={edu.degree}
                className="flex min-h-[100svh] items-center py-10"
              >
                <motion.div
                  className="w-full"
                  initial={{ opacity: 0, x: 120 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.35 }}
                  transition={{
                    duration: 0.65,
                    ease: 'easeOut',
                  }}
                >
                  <EducationCard edu={edu} />
                </motion.div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Desktop: এক screen scroll-এ একটি card */}
      <section
        ref={scrollSectionRef}
        className="education-scroll relative h-[500vh] bg-gradient-to-br from-gray-950/30 via-transparent to-gray-950/30"
      >
        <div className="sticky top-0 flex h-screen items-center overflow-hidden pt-20 pb-5">
          <div className="site-container">
            <EducationHeader />

            <div className="mt-9 grid grid-cols-3 items-stretch gap-5 xl:gap-6">
              {educationData.map((edu, index) => (
                <motion.div
                  key={edu.degree}
                  style={{ ...cardAnimations[index], willChange: 'transform, opacity' }}
                  className="h-full"
                >
                  <EducationCard edu={edu} />
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Education;