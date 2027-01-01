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
import SmoothScroll from '../components/3d/SmoothScroll';
import RainbowRoad from '../components/3d/RainbowRoad';
import { scrollToTarget } from '../components/3d/scrollState';
import { recordVisit } from '../Shared/visitCounter';
import SafeBoundary, { canUseWebGL } from '../Shared/SafeBoundary';

// Start downloading the 3D scene while the intro animation plays.
const loadScene = () => import('../components/3d/Scene3D');
const Scene3D = lazy(loadScene);
// Checked once: without WebGL the site simply runs without the 3D layer.
const hasWebGL = canUseWebGL();

const Home = () => {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    recordVisit();
    if (hasWebGL) loadScene().catch(() => {});
    const timer = setTimeout(() => setIsLoading(false), 3000);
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
        style={{ background: '#000' }}
      />
      {/* Mounted under the intro screen so shaders compile before it lifts. */}
      <SmoothScroll />
      {hasWebGL && (
        <SafeBoundary>
          <Suspense fallback={null}>
            <Scene3D />
          </Suspense>
        </SafeBoundary>
      )}
      {/* Ambient light: soft colour pools over the black, behind all content. */}
      <div aria-hidden="true" className="ambient-light pointer-events-none fixed inset-0 z-0" />

      <AnimatePresence mode="wait">
        {isLoading ? (
          <LoadingSpinner key="loading" />
        ) : (
          <React.Fragment key="home-content">

            <Hero />
            <RainbowRoad />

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
          </React.Fragment>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Home;