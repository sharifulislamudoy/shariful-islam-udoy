import React, { useEffect, useState } from 'react';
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

const Home = () => {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 3500);
    return () => clearTimeout(timer);
  }, []);

  // Support deep links such as /classic#contact coming from the 3D game.
  useEffect(() => {
    if (isLoading || !window.location.hash) return;
    const t = setTimeout(() => {
      document.querySelector(window.location.hash)?.scrollIntoView({ behavior: 'smooth' });
    }, 150);
    return () => clearTimeout(t);
  }, [isLoading]);

  return (
    <div className="bg-black text-slate-50">
      <AnimatePresence mode="wait">
        {isLoading ? (
          <LoadingSpinner key="loading" />
        ) : (
          <React.Fragment key="home-content">
            <Hero />

            <div className="relative z-10 bg-black">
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