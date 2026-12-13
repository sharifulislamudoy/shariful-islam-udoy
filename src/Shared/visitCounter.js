// Visitor counter client. Home calls recordVisit() once per page load
// (every visit counts, repeat visits included); the navbar subscribes.
import { useEffect, useState } from 'react';

const API = `${import.meta.env.VITE_VISIT_API_BASE || ''}/api/visit`;

let count = null;
let request = null;
let posted = false;
const listeners = new Set();

function publish(value) {
  count = value;
  listeners.forEach((fn) => fn(value));
}

function load(method) {
  return fetch(API, { method, keepalive: true })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((d) => {
      // A late GET must not overwrite the fresher POST result.
      if (typeof d.count === 'number' && (method === 'POST' || !posted)) publish(d.count);
    })
    .catch(() => {}); // counter is decorative: fail silently
}

// Module-level guard so React StrictMode / remounts don't double count.
export function recordVisit() {
  if (!request || request.method !== 'POST') {
    posted = true;
    request = { method: 'POST', p: load('POST') };
  }
  return request.p;
}

export function useVisitCount() {
  const [value, setValue] = useState(count);
  useEffect(() => {
    listeners.add(setValue);
    // Wait a tick: on the home page recordVisit() runs right after and its
    // POST already returns the count, so a GET is only needed on other pages.
    const t = setTimeout(() => {
      if (count === null && !request) request = { method: 'GET', p: load('GET') };
    }, 0);
    return () => {
      clearTimeout(t);
      listeners.delete(setValue);
    };
  }, []);
  return value;
}
