import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'react-router';
import { PROFILE, WORLD_RADIUS, ZONES } from './gameData';
import ZoneContent from './ZoneContent';
import { travelTo } from './store';

const pad = (n) => String(n).padStart(2, '0');

/* ---------- big info panel on top ---------- */

function InfoPanel({ zone, projects, collapsed, onToggle }) {
  return (
    <AnimatePresence mode="wait">
      {zone && (
        <motion.section
          key={zone.id}
          initial={{ opacity: 0, y: -40, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -30, scale: 0.97 }}
          transition={{ type: 'spring', stiffness: 260, damping: 26 }}
          className="pointer-events-auto absolute left-1/2 top-16 z-20 w-[min(1100px,calc(100%-1.5rem))] -translate-x-1/2 overflow-hidden rounded-3xl border bg-slate-950/80 shadow-2xl backdrop-blur-xl md:top-20"
          style={{ borderColor: `${zone.color}55`, boxShadow: `0 0 60px ${zone.color}22` }}
        >
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-1"
            style={{ background: `linear-gradient(90deg, transparent, ${zone.color}, transparent)` }}
          />
          <header className="flex items-start justify-between gap-4 px-4 pb-2 pt-4 md:px-8 md:pb-3 md:pt-7">
            <div className="min-w-0">
              <p className="font-mono text-xs font-bold tracking-[0.35em] md:text-sm" style={{ color: zone.color }}>
                LEVEL {pad(zone.level)} / {pad(ZONES.length)}
              </p>
              <h2 className="mt-1 text-2xl font-black uppercase leading-none tracking-tight text-white sm:text-5xl md:text-6xl">
                {zone.title}
              </h2>
              <p className="mt-1 text-xs text-slate-400 md:mt-2 md:text-base">{zone.tagline}</p>
            </div>
            <button
              type="button"
              onClick={onToggle}
              className="shrink-0 rounded-xl border border-slate-700 px-3 py-2 text-xs font-bold text-slate-300 hover:border-slate-400 hover:text-white"
              aria-expanded={!collapsed}
            >
              {collapsed ? 'Show details' : 'Hide'}
            </button>
          </header>
          {!collapsed && (
            <div className="max-h-[30vh] overflow-y-auto px-4 pb-5 text-sm md:max-h-[48vh] md:px-8 md:pb-6 md:text-base">
              <ZoneContent zone={zone} projects={projects} />
            </div>
          )}
        </motion.section>
      )}
    </AnimatePresence>
  );
}

/* ---------- minimap ---------- */

function Minimap({ store, visited, activeZoneId, onTravel }) {
  const robotRef = useRef();
  const coneRef = useRef();
  const size = 168;
  const scale = (size / 2 - 10) / WORLD_RADIUS;

  useEffect(() => {
    let frame;
    const tick = () => {
      const s = store.current;
      const x = size / 2 + s.position.x * scale;
      const y = size / 2 + s.position.z * scale;
      if (robotRef.current) robotRef.current.setAttribute('transform', `translate(${x} ${y})`);
      if (coneRef.current) {
        const deg = (-s.heading * 180) / Math.PI + 180;
        coneRef.current.setAttribute('transform', `translate(${x} ${y}) rotate(${deg})`);
      }
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [store, scale]);

  return (
    <div className="pointer-events-auto rounded-2xl border border-slate-700/70 bg-slate-950/75 p-2 backdrop-blur-md">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="block">
        <circle cx={size / 2} cy={size / 2} r={size / 2 - 4} fill="#020617" stroke="#1e3a8a" strokeWidth="1.5" />
        <circle cx={size / 2} cy={size / 2} r={26 * scale} fill="none" stroke="#22d3ee" strokeOpacity="0.35" strokeDasharray="3 4" />
        {ZONES.map((z) => {
          const x = size / 2 + z.position[0] * scale;
          const y = size / 2 + z.position[2] * scale;
          const isActive = activeZoneId === z.id;
          return (
            <g
              key={z.id}
              transform={`translate(${x} ${y})`}
              onClick={() => onTravel(z)}
              className="cursor-pointer"
              role="button"
              aria-label={`Travel to level ${z.level}: ${z.title}`}
            >
              <title>{`Level ${z.level}: ${z.title}`}</title>
              <circle r={isActive ? 11 : 9} fill={visited.has(z.id) ? z.color : '#0f172a'} stroke={z.color} strokeWidth="2" />
              <text
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="9"
                fontWeight="800"
                fill={visited.has(z.id) ? '#020617' : z.color}
              >
                {z.level}
              </text>
            </g>
          );
        })}
        <g ref={coneRef}>
          <path d="M0 0 L-9 -20 L9 -20 Z" fill="#22d3ee" fillOpacity="0.25" />
        </g>
        <g ref={robotRef}>
          <circle r="5" fill="#ffffff" stroke="#22d3ee" strokeWidth="2" />
        </g>
      </svg>
      <p className="mt-1 text-center font-mono text-[10px] tracking-widest text-slate-500">TAP A LEVEL TO TRAVEL</p>
    </div>
  );
}

/* ---------- touch joystick ---------- */

function Joystick({ store }) {
  const baseRef = useRef();
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const pointerId = useRef(null);

  const update = (e) => {
    const rect = baseRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const max = rect.width / 2 - 18;
    const len = Math.hypot(dx, dy);
    if (len > max) {
      dx = (dx / len) * max;
      dy = (dy / len) * max;
    }
    setKnob({ x: dx, y: dy });
    const j = store.current.joystick;
    j.x = dx / max;
    j.y = dy / max;
    j.active = true;
  };

  const end = () => {
    pointerId.current = null;
    setKnob({ x: 0, y: 0 });
    Object.assign(store.current.joystick, { x: 0, y: 0, active: false });
  };

  return (
    <div
      ref={baseRef}
      className="pointer-events-auto relative h-28 w-28 touch-none rounded-full border-2 border-cyan-400/40 bg-slate-950/50 backdrop-blur-md"
      onPointerDown={(e) => {
        pointerId.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        update(e);
      }}
      onPointerMove={(e) => pointerId.current === e.pointerId && update(e)}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <div
        className="absolute left-1/2 top-1/2 h-14 w-14 rounded-full bg-cyan-400/80 shadow-[0_0_25px_rgba(34,211,238,0.7)]"
        style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
      />
    </div>
  );
}

/* ---------- intro / start screen ---------- */

function StartScreen({ onStart, isTouch }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.04 }}
      transition={{ duration: 0.5 }}
      className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-gradient-to-b from-black/40 via-black/20 to-black/60 p-4"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[8vh] bg-black" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[8vh] bg-black" />
      <motion.img
        src="/game/hero.webp"
        alt=""
        aria-hidden="true"
        initial={{ opacity: 0, x: 40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.8, delay: 0.2 }}
        className="pointer-events-none absolute bottom-[8vh] right-[3vw] hidden h-[78vh] max-h-[820px] object-contain drop-shadow-[0_0_40px_rgba(99,102,241,0.45)] lg:block"
      />
      <div className="relative w-full max-w-2xl text-center lg:mr-[22vw]">
        <p className="font-mono text-xs font-bold tracking-[0.5em] text-cyan-400 md:text-sm">PORTFOLIO · THE GAME</p>
        <h1 className="mt-3 bg-gradient-to-br from-white via-sky-200 to-fuchsia-400 bg-clip-text text-5xl font-black uppercase leading-none text-transparent drop-shadow-[0_0_30px_rgba(244,114,182,0.35)] md:text-7xl">
          {PROFILE.name}
        </h1>
        <p className="mt-3 text-lg text-slate-300 md:text-xl">{PROFILE.role}</p>
        <p className="mx-auto mt-5 max-w-lg text-sm text-slate-400 md:text-base">
          Guide Udoy through {ZONES.length} levels. Each glowing platform unlocks a part of my story: skills, projects,
          experience and more.
        </p>

        <div className="mx-auto mt-6 grid max-w-xl grid-cols-2 gap-2 text-left text-xs text-slate-300 sm:grid-cols-4 md:text-sm">
          {(isTouch
            ? [
                ['Joystick', 'Move'],
                ['Drag', 'Look around'],
                ['Tap ground', 'Walk there'],
                ['Pinch', 'Zoom'],
              ]
            : [
                ['WASD / ↑↓←→', 'Move'],
                ['Shift', 'Run'],
                ['Space', 'Jump'],
                ['Mouse drag', 'Look · Click to walk'],
              ]
          ).map(([k, v]) => (
            <div key={k} className="rounded-xl border border-slate-700/70 bg-slate-900/70 p-3">
              <p className="font-mono font-bold text-cyan-300">{k}</p>
              <p className="text-slate-400">{v}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onStart}
            autoFocus
            className="group relative rounded-2xl bg-cyan-400 px-10 py-4 text-lg font-black uppercase tracking-widest text-slate-950 shadow-[0_0_40px_rgba(34,211,238,0.55)] transition hover:scale-105 hover:bg-cyan-300"
          >
            ▶ Start Game
          </button>
          <Link
            to="/classic"
            className="rounded-2xl border border-slate-600 px-6 py-4 text-sm font-bold uppercase tracking-widest text-slate-300 hover:border-slate-300 hover:text-white"
          >
            Classic portfolio
          </Link>
        </div>
      </div>
    </motion.div>
  );
}

/* ---------- main HUD ---------- */

export default function HUD({
  store,
  started,
  onStart,
  activeZone,
  visited,
  projects,
  toast,
  onResetProgress,
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [isTouch, setIsTouch] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [dismissedFinish, setDismissedFinish] = useState(false);

  useEffect(() => {
    setIsTouch(window.matchMedia('(pointer: coarse)').matches);
  }, []);

  // Re-open the panel each time a new level is entered.
  useEffect(() => {
    if (activeZone) setCollapsed(false);
  }, [activeZone]);

  const travel = (zone) => travelTo(store.current, zone);

  const nextZone = ZONES.find((z) => !visited.has(z.id));
  const allDone = visited.size === ZONES.length;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 select-none text-slate-100">
      {/* Top bar */}
      <div className="absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-3 p-3 md:p-4">
        <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-slate-700/70 bg-slate-950/70 px-3 py-2 backdrop-blur-md">
          <img src="/logo.png" alt="" className="h-7 w-7 rounded-lg object-cover" onError={(e) => (e.currentTarget.style.display = 'none')} />
          <div className="leading-tight">
            <p className="text-sm font-extrabold tracking-wide">UDOY.QUEST</p>
            <div className="mt-1 flex items-center gap-2">
              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-800 md:w-32">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500"
                  animate={{ width: `${(visited.size / ZONES.length) * 100}%` }}
                />
              </div>
              <span className="font-mono text-[10px] text-slate-400">
                {visited.size}/{ZONES.length}
              </span>
            </div>
          </div>
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowHelp((v) => !v)}
            className="rounded-xl border border-slate-700/70 bg-slate-950/70 px-3 py-2 text-xs font-bold text-slate-300 backdrop-blur-md hover:text-white"
          >
            Controls
          </button>
          <Link
            to="/classic"
            className="rounded-xl border border-slate-700/70 bg-slate-950/70 px-3 py-2 text-xs font-bold text-slate-300 backdrop-blur-md hover:text-white"
          >
            Classic<span className="hidden sm:inline"> view</span>
          </Link>
        </div>
      </div>

      {started && (
        <InfoPanel zone={activeZone} projects={projects} collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      )}

      {/* Hint when not inside a level */}
      <AnimatePresence>
        {started && !activeZone && nextZone && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="pointer-events-auto absolute left-1/2 top-20 z-20 flex -translate-x-1/2 items-center gap-3 whitespace-nowrap rounded-2xl border border-slate-700/70 bg-slate-950/75 px-4 py-2.5 text-sm backdrop-blur-md md:top-24"
          >
            <span className="text-slate-400">Next:</span>
            <span className="font-bold" style={{ color: nextZone.color }}>
              Level {nextZone.level} · {nextZone.title}
            </span>
            <button
              type="button"
              onClick={() => travel(nextZone)}
              className="rounded-lg px-2.5 py-1 text-xs font-black uppercase text-slate-950"
              style={{ background: nextZone.color }}
            >
              Go
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Level-entered toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.3 }}
            transition={{ type: 'spring', stiffness: 300, damping: 18 }}
            className="absolute bottom-48 left-1/2 z-20 -translate-x-1/2 text-center md:bottom-40"
          >
            <p
              className="font-mono text-2xl font-black uppercase tracking-[0.3em] md:text-4xl"
              style={{ color: toast.color, textShadow: `0 0 30px ${toast.color}` }}
            >
              {toast.text}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom-left: controls or joystick */}
      {started && (
        <div className="absolute bottom-4 left-4 z-20 flex items-end gap-3">
          {isTouch ? (
            <Joystick store={store} />
          ) : (
            (showHelp || visited.size < 2) && (
              <div className="rounded-2xl border border-slate-700/70 bg-slate-950/70 p-3 font-mono text-[11px] leading-5 text-slate-400 backdrop-blur-md">
                <p><span className="text-cyan-300">WASD</span> move · <span className="text-cyan-300">Shift</span> run</p>
                <p><span className="text-cyan-300">Space</span> jump · <span className="text-cyan-300">1–8</span> travel</p>
                <p><span className="text-cyan-300">Drag</span> look · <span className="text-cyan-300">Click</span> walk · <span className="text-cyan-300">Wheel</span> zoom</p>
              </div>
            )
          )}
        </div>
      )}

      {isTouch && started && (
        <button
          type="button"
          onPointerDown={() => {
            store.current.jumpRequested = true;
          }}
          className="pointer-events-auto absolute bottom-40 right-5 z-20 h-16 w-16 rounded-full border-2 border-cyan-400/50 bg-slate-950/60 font-black text-cyan-300 backdrop-blur-md active:scale-95"
        >
          JUMP
        </button>
      )}

      {/* Bottom-right: minimap */}
      {started && (
        <div className="absolute bottom-4 right-4 z-20 origin-bottom-right scale-[0.6] md:scale-100">
          <Minimap store={store} visited={visited} activeZoneId={activeZone?.id} onTravel={travel} />
        </div>
      )}

      {showHelp && started && isTouch && (
        <div className="pointer-events-auto absolute left-1/2 top-20 z-30 -translate-x-1/2 rounded-2xl border border-slate-700 bg-slate-950/90 p-4 text-sm text-slate-300">
          Joystick to move · drag to look · tap ground to walk · pinch to zoom · tap a level on the map to travel
        </div>
      )}

      {/* All levels completed */}
      <AnimatePresence>
        {started && allDone && !dismissedFinish && !activeZone && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30 }}
            className="pointer-events-auto absolute left-1/2 top-1/2 z-30 w-[min(480px,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-cyan-400/50 bg-slate-950/90 p-6 text-center shadow-[0_0_60px_rgba(34,211,238,0.3)] backdrop-blur-xl"
          >
            <p className="text-5xl">🏆</p>
            <p className="mt-2 font-mono text-xs font-bold tracking-[0.4em] text-cyan-400">ALL LEVELS COMPLETE</p>
            <p className="mt-2 text-2xl font-black text-white">Thanks for playing!</p>
            <p className="mt-2 text-sm text-slate-400">You explored the whole portfolio. Ready for the final boss: working together?</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <a href={`mailto:${PROFILE.email}`} className="rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-black text-slate-950">
                Hire me
              </a>
              <button
                type="button"
                onClick={() => setDismissedFinish(true)}
                className="rounded-xl border border-slate-600 px-5 py-2.5 text-sm font-bold text-slate-300"
              >
                Keep exploring
              </button>
              <button
                type="button"
                onClick={() => {
                  setDismissedFinish(false);
                  onResetProgress();
                }}
                className="rounded-xl px-3 py-2.5 text-xs font-bold text-slate-500 hover:text-slate-300"
              >
                Reset progress
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>{!started && <StartScreen onStart={onStart} isTouch={isTouch} />}</AnimatePresence>
    </div>
  );
}

