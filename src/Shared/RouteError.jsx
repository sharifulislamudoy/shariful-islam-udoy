import { useEffect } from 'react';
import { useRouteError } from 'react-router';

// A stale tab after a new deploy asks for files that no longer exist:
// reload once to pick up the new build instead of showing an error.
const isStaleChunk = (e) =>
  /dynamically imported module|Importing a module script failed|Failed to fetch/i.test(String(e?.message || e));

export default function RouteError() {
  const error = useRouteError();

  useEffect(() => {
    if (isStaleChunk(error) && !sessionStorage.getItem('reloaded-for-chunk')) {
      sessionStorage.setItem('reloaded-for-chunk', '1');
      window.location.reload();
    }
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-black px-6 text-center text-slate-100">
      <div className="max-w-md">
        <h1 className="text-2xl font-semibold">Something went wrong</h1>
        <p className="mt-3 text-slate-400">The page hit an unexpected problem. Reloading usually fixes it.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-6 rounded-lg bg-blue-500 px-5 py-2.5 font-semibold text-white hover:bg-blue-400"
        >
          Reload
        </button>
      </div>
    </div>
  );
}
