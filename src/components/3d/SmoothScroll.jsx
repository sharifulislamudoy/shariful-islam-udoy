import { useEffect } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { motion, useScroll, useSpring } from 'framer-motion';

// Buttery inertial scrolling (Lenis) + a glowing reading-progress bar.
export default function SmoothScroll() {
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const lenis = reduce
      ? null
      : new Lenis({
          autoRaf: true,
          lerp: 0.085,
          wheelMultiplier: 0.95,
          touchMultiplier: 1.4,
          smoothWheel: true,
        });
    window.__lenis = lenis;

    return () => {
      lenis?.destroy();
      window.__lenis = null;
    };
  }, []);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.3 });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="pointer-events-none fixed left-0 right-0 top-0 z-[60] h-[3px] origin-left bg-gradient-to-r from-blue-500 via-cyan-400 to-blue-500 shadow-[0_0_14px_rgba(34,211,238,0.8)]"
    />
  );
}
