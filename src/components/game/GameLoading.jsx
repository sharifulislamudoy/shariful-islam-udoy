const GameLoading = () => (
  <div className="fixed inset-0 flex flex-col items-center justify-center gap-4 bg-[#030712] text-cyan-300">
    <div className="h-12 w-12 animate-spin rounded-full border-4 border-cyan-400/20 border-t-cyan-400" />
    <p className="font-mono text-xs tracking-[0.4em]">LOADING WORLD…</p>
  </div>
);

export default GameLoading;
