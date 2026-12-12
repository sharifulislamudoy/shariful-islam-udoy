import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import GameScene from '../components/game/GameScene';
import HUD from '../components/game/HUD';
import { ZONES } from '../components/game/gameData';
import { createGameStore, travelTo } from '../components/game/store';

const STORAGE_KEY = 'udoy-quest-visited';
const GAME_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'Space',
]);

function loadVisited() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return new Set(saved.filter((id) => ZONES.some((z) => z.id === id)));
  } catch {
    return new Set();
  }
}

export default function GamePortfolio() {
  const store = useRef(null);
  if (!store.current) store.current = createGameStore();

  const [started, setStarted] = useState(false);
  const [activeZoneId, setActiveZoneId] = useState(null);
  const [visited, setVisited] = useState(loadVisited);
  const [projects, setProjects] = useState([]);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef();

  useEffect(() => {
    document.title = 'Shariful Islam Udoy | Portfolio Game';
    const controller = new AbortController();
    fetch(`${import.meta.env.BASE_URL}projects.json`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => Array.isArray(data) && setProjects(data))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...visited]));
  }, [visited]);

  const start = useCallback(() => {
    store.current.paused = false;
    setStarted(true);
  }, []);

  // Keyboard input.
  useEffect(() => {
    const isTyping = (e) => ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName) || e.target?.isContentEditable;

    const down = (e) => {
      if (isTyping(e)) return;
      if (!started && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        start();
        return;
      }
      if (GAME_KEYS.has(e.code)) e.preventDefault();
      if (e.code === 'Space') store.current.jumpRequested = true;
      const digit = Number(e.key);
      if (started && digit >= 1 && digit <= ZONES.length) {
        travelTo(store.current, ZONES[digit - 1]);
      }
      store.current.keys.add(e.code);
    };
    const up = (e) => store.current.keys.delete(e.code);
    const clear = () => store.current.keys.clear();

    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clear);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear);
    };
  }, [started, start]);

  const visitedRef = useRef(visited);
  visitedRef.current = visited;

  const onZoneChange = useCallback((id) => {
    setActiveZoneId(id);
    if (!id || visitedRef.current.has(id)) return;
    const zone = ZONES.find((z) => z.id === id);
    setVisited((prev) => new Set(prev).add(id));
    clearTimeout(toastTimer.current);
    setToast({ id: `${id}-${Date.now()}`, text: `Level ${zone.level} unlocked`, color: zone.color });
    toastTimer.current = setTimeout(() => setToast(null), 1800);
  }, []);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const activeZone = useMemo(() => ZONES.find((z) => z.id === activeZoneId) || null, [activeZoneId]);

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#030712]">
      <GameScene store={store} activeZoneId={activeZoneId} visited={visited} onZoneChange={onZoneChange} />
      <HUD
        store={store}
        started={started}
        onStart={start}
        activeZone={activeZone}
        visited={visited}
        projects={projects}
        toast={toast}
        onResetProgress={() => setVisited(new Set())}
      />
    </div>
  );
}
