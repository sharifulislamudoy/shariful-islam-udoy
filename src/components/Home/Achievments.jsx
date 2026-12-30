import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

const achievementsData = [
  {
    title: 'Complete Web Development Course',
    organization: 'Programming Hero',
    year: '2025',
    description:
      'Recognized for outstanding academic performance with perfect GPA in consecutive semesters. Maintained top 2% of the class.',
    driveLink:
      'https://drive.google.com/file/d/1Qa7Xyx-lOn6JfPmG5EzlyTYj9kzz64z9/view?usp=drive_link',
    color: 'from-purple-500 to-indigo-500',
  },
  {
    title: 'Web Design and Development',
    organization: 'NSDA',
    year: '2025',
    description:
      'Recognized for outstanding academic performance with perfect GPA in consecutive semesters. Maintained top 2% of the class.',
    driveLink:
      'https://drive.google.com/file/d/1pOIytWLfQ7KZLyiXvhNYGexRU9GHNz8V/view?usp=drive_link',
    color: 'from-yellow-500 to-orange-500',
  },
  {
    title: 'Recommendation Letter',
    organization: 'Programming Hero',
    year: '2025',
    description:
      'Recognized for outstanding academic performance with perfect GPA in consecutive semesters. Maintained top 2% of the class.',
    driveLink:
      'https://drive.google.com/file/d/1HK_2EhwGuGfiaNsKaC1twq-MVER1LW2v/view?usp=sharing',
    color: 'from-blue-500 to-emerald-500',
  },
];

const getDrivePreviewLink = (driveLink) => {
  const fileId = driveLink.match(/\/d\/([^/]+)/)?.[1];

  return fileId
    ? `https://drive.google.com/file/d/${fileId}/preview`
    : driveLink;
};

const AchievementHeader = () => (
  <div className="text-center">
    <h2 className="mb-3 text-4xl font-bold md:text-5xl">
      <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
        Achievements
      </span>
    </h2>

    <div className="mx-auto h-1 w-24 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500" />

    <p className="mx-auto mt-4 max-w-2xl text-base text-gray-300 md:text-lg">
      Recognitions and accomplishments that highlight my dedication and
      excellence in academics, research, and competitions.
    </p>
  </div>
);

const AchievementCard = ({ achievement }) => (
  <div className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-gray-700 bg-gray-800/50 p-5 transition-colors duration-300 hover:border-yellow-500/40 xl:p-6">
    <div
      className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${achievement.color} opacity-5 transition-opacity duration-300 group-hover:opacity-10`}
    />

    <div className="relative flex flex-grow flex-col">
      <div className="absolute right-0 top-0">
        <span
          className={`rounded-full bg-gradient-to-r ${achievement.color} px-3 py-1 text-xs font-medium text-white`}
        >
          {achievement.year}
        </span>
      </div>

      <h3 className="mb-2 pr-16 text-xl font-bold text-white">
        {achievement.title}
      </h3>

      <p className="mb-3 font-semibold text-yellow-400">
        {achievement.organization}
      </p>

      <p className="mb-4 flex-grow text-sm leading-relaxed text-gray-400">
        {achievement.description}
      </p>

      <div className="overflow-hidden rounded-lg border border-gray-600 bg-gray-900">
        <div className="aspect-video">
          <iframe
            src={getDrivePreviewLink(achievement.driveLink)}
            className="h-full w-full"
            title={`Preview of ${achievement.title}`}
            loading="lazy"
          />
        </div>
      </div>
    </div>
  </div>
);

const AchievementNote = () => (
  <div className="mx-auto max-w-2xl rounded-xl border border-gray-700 bg-gray-800/30 p-4 text-center">
    <p className="text-sm text-gray-400">
      <strong>Note:</strong> All certificates and documents are hosted on
      Google Drive. You can view them directly in the preview or open
      them in Drive for full functionality.
    </p>
  </div>
);

const Achievements = () => {
  const scrollSectionRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: scrollSectionRef,
    offset: ['start start', 'end end'],
  });

  /*
    Section: 500vh
    Sticky screen: 100vh
    ব্যবহারযোগ্য scroll: 400vh

    0–25%   → ১ম card বাম থেকে ডান পাশের slot-এ
    25–50%  → ২য় card বাম থেকে মাঝের slot-এ
    50–75%  → ৩য় card বাম থেকে বাম পাশের slot-এ
    75–100% → তিনটি card একসঙ্গে দৃশ্যমান
  */

  const firstX = useTransform(
    scrollYProgress,
    [0, 0.25],
    ['-100vw', '0vw']
  );
  const firstOpacity = useTransform(
    scrollYProgress,
    // JS-computed: native ScrollTimeline mis-maps opacity on tall sections
    (v) => Math.min(1, Math.max(0, (v - 0) / (0.06 - 0)))
  );

  const secondX = useTransform(
    scrollYProgress,
    [0.25, 0.5],
    ['-100vw', '0vw']
  );
  const secondOpacity = useTransform(
    scrollYProgress,
    // JS-computed: native ScrollTimeline mis-maps opacity on tall sections
    (v) => Math.min(1, Math.max(0, (v - 0.25) / (0.31 - 0.25)))
  );

  const thirdX = useTransform(
    scrollYProgress,
    [0.5, 0.75],
    ['-100vw', '0vw']
  );
  const thirdOpacity = useTransform(
    scrollYProgress,
    // JS-computed: native ScrollTimeline mis-maps opacity on tall sections
    (v) => Math.min(1, Math.max(0, (v - 0.5) / (0.56 - 0.5)))
  );

  const animations = [
    { x: firstX, opacity: firstOpacity },
    { x: secondX, opacity: secondOpacity },
    { x: thirdX, opacity: thirdOpacity },
  ];

  /*
    Grid-এর visual order উল্টো:
    বামে ৩য় card, মাঝে ২য় card, ডানে ১ম card।
    কিন্তু animation-এর order থাকবে ১ম → ২য় → ৩য়।
  */
  const desktopCards = [
    { achievement: achievementsData[2], animation: animations[2] },
    { achievement: achievementsData[1], animation: animations[1] },
    { achievement: achievementsData[0], animation: animations[0] },
  ];

  return (
    <div id="achievement">
      <style>{`
        .achievement-stacked {
          display: block;
        }

        .achievement-scroll {
          display: none;
        }

        @media (min-width: 1024px) and (min-height: 760px) {
          .achievement-stacked {
            display: none;
          }

          .achievement-scroll {
            display: block;
          }
        }
      `}</style>

      {/* Mobile এবং কম উচ্চতার screen */}
      <section className="achievement-stacked overflow-x-hidden bg-gradient-to-br from-gray-950/30 via-transparent to-gray-950/30 py-20">
        <div className="site-container [&>*]:mx-auto [&>*]:max-w-3xl">
          <AchievementHeader />

          <div className="mt-10">
            {achievementsData.map((achievement) => (
              <div
                key={achievement.title}
                className="flex min-h-[100svh] items-center py-10"
              >
                <motion.div
                  className="w-full"
                  initial={{ opacity: 0, x: -120 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.35 }}
                  transition={{ duration: 0.65, ease: 'easeOut' }}
                >
                  <AchievementCard achievement={achievement} />
                </motion.div>
              </div>
            ))}
          </div>

          <AchievementNote />
        </div>
      </section>

      {/* Desktop sticky scroll */}
      <section
        ref={scrollSectionRef}
        className="achievement-scroll relative h-[500vh] bg-gradient-to-br from-gray-950/30 via-transparent to-gray-950/30"
      >
        <div className="sticky top-0 flex h-screen items-center overflow-hidden pt-20 pb-5">
          <div className="site-container">
            <AchievementHeader />

            <div className="mt-7 grid grid-cols-3 items-stretch gap-5 xl:gap-6">
              {desktopCards.map(({ achievement, animation }) => (
                <motion.div
                  key={achievement.title}
                  style={{ ...animation, willChange: 'transform, opacity' }}
                  className="h-full"
                >
                  <AchievementCard achievement={achievement} />
                </motion.div>
              ))}
            </div>

            <div className="mt-6">
              <AchievementNote />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Achievements;