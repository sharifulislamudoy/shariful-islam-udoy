import React from 'react';
import { motion } from 'framer-motion';
import { IoIosArrowBack, IoIosArrowForward } from 'react-icons/io';
import './LoadingSpinner.css';

// Total intro ≈ 1.1s of motion; Home lifts it shortly after (see INTRO_MS).
const LoadingSpinner = () => (
  <motion.div
    initial={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    transition={{ duration: 0.45, ease: 'easeOut' }}
    className="intro-loader"
    role="status"
    aria-label="Loading"
  >
    <div className="intro-loader__mark">
      <span className="intro-loader__chevron intro-loader__chevron--left">
        <IoIosArrowBack />
      </span>
      <span className="intro-loader__slash" aria-hidden="true" />
      <span className="intro-loader__chevron intro-loader__chevron--right">
        <IoIosArrowForward />
      </span>
    </div>
  </motion.div>
);

export default LoadingSpinner;
