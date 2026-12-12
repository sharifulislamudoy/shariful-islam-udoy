const GameLoading = () => (
  <div
    className="fixed inset-0 flex flex-col items-center justify-center gap-4 bg-[#050a1f] bg-cover bg-center text-cyan-300"
    style={{ backgroundImage: 'linear-gradient(rgba(5,10,31,0.55), rgba(5,10,31,0.75)), url(/game/neon-coast.webp)' }}
  >
    <div className="h-12 w-12 animate-spin rounded-full border-4 border-cyan-400/20 border-t-cyan-400" />
    <p className="font-mono text-xs tracking-[0.4em]">LOADING WORLD…</p>
  </div>
);

export default GameLoading;
