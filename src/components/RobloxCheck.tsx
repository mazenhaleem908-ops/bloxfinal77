import React, { useEffect, useState } from 'react';

type Result = { found?: boolean; name?: string; displayName?: string; image?: string; error?: boolean };

export const RobloxCheck: React.FC<{ username: string }> = ({ username }) => {
  const [state, setState] = useState<{ q: string; r: Result } | null>(null);
  const q = username.trim();

  useEffect(() => {
    if (q.length < 3) return;
    let live = true;
    const timer = setTimeout(() => {
      fetch(`/api/roblox?username=${encodeURIComponent(q)}`)
        .then((res) => (res.ok ? res.json() : { error: true }))
        .catch(() => ({ error: true }))
        .then((r: Result) => live && setState({ q, r }));
    }, 600);
    return () => { live = false; clearTimeout(timer); };
  }, [q]);

  if (q.length < 3) return null;
  const r = state?.q === q ? state.r : null;
  return (
    <div className="mt-2 flex items-center gap-3 text-sm font-semibold text-slate-700" aria-live="polite">
      {r?.image && <img src={r.image} alt={r.name} referrerPolicy="no-referrer" className="w-28 h-28 rounded-xl bg-slate-50" />}
      <span>
        {!r ? 'Checking…' : r.error ? 'Could not check right now' : r.found ? `✓ ${r.name} (${r.displayName})` : '✗ No Roblox account with this username'}
      </span>
    </div>
  );
};
