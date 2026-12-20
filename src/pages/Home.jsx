import React, { lazy, Suspense, useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import LoadingSpinner from '../Shared/LoadingSpinner';
import Hero from '../components/Home/Hero';
import AboutMe from '../components/Home/AboutMe';
import Experience from '../components/Home/Experience';
import Education from '../components/Home/Education';
import MessageButton from '../components/Home/MessageButton';
import Achievements from '../components/Home/Achievments';
import ContactLocationSection from '../components/Home/ContactLocationSection';
import SkillSection from '../components/Home/Skills';
import Projects from '../components/Projects/Projects';
import AnimeCompanion from '../components/Home/AnimeCompanion';
import SmoothScroll from '../components/3d/SmoothScroll';
import { scrollToTarget } from '../components/3d/scrollState';
import { recordVisit } from '../Shared/visitCounter';

// Start downloading the 3D scene while the intro animation plays.
const loadScene = () => import('../components/3d/Scene3D');
const Scene3D = lazy(loadScene);

const Home = () => {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    recordVisit();
    loadScene();
    const timer = setTimeout(() => setIsLoading(false), 1600);
    return () => clearTimeout(timer);
  }, []);

  // Support deep links such as /#contact (e.g. returning from a project page).
  useEffect(() => {
    if (isLoading || !window.location.hash) return;
    const t = setTimeout(() => {
      scrollToTarget(window.location.hash);
    }, 150);
    return () => clearTimeout(t);
  }, [isLoading]);

  return (
    <div className="relative text-slate-50">
      {/* Deep-navy backdrop the 3D layer floats on */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 60% at 75% 15%, rgba(30,64,175,0.35) 0%, transparent 60%), radial-gradient(ellipse 70% 60% at 10% 85%, rgba(8,145,178,0.18) 0%, transparent 60%), linear-gradient(180deg, #050b1f 0%, #030712 55%, #02040d 100%)',
        }}
      />
      {/* Mounted under the intro screen so shaders compile before it lifts. */}
      <SmoothScroll />
      <Suspense fallback={null}>
        <Scene3D />
      </Suspense>

      <AnimatePresence mode="wait">
        {isLoading ? (
          <LoadingSpinner key="loading" />
        ) : (
          <React.Fragment key="home-content">

            <Hero />

            <div className="relative z-10">
              <AboutMe />
              <SkillSection />
              <Projects />
              <Experience />
              <Education />
              <Achievements />
              <ContactLocationSection />
            </div>

            <MessageButton />
            <AnimeCompanion />
          </React.Fragment>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Home;