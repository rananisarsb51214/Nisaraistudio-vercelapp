'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Activity, Lock, RefreshCw, ShieldCheck } from 'lucide-react';

type CheckState = 'up' | 'down' | 'not_configured';

interface HealthCheckItem {
  name: string;
  state: CheckState;
  ms?: number;
  detail?: string;
}

interface HealthResponse {
  overall: 'ok' | 'degraded' | 'down';
  checkedAt: string;
  checks: HealthCheckItem[];
}

const STATE_LABEL: Record<CheckState, string> = {
  up: 'Reachable',
  down: 'Down',
  not_configured: 'Not configured',
};

const STATE_CLASSES: Record<CheckState, string> = {
  up: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  down: 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400',
  not_configured: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
};

function AdminDeployControl() {
  const [open, setOpen] = useState(false);
  const [token, setToken] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleTriggerDeploy(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = token.trim();
    if (!trimmed || busy) return;

    setBusy(true);
    setMessage('');
    try {
      const res = await fetch('/api/deploy', {
        method: 'POST',
        headers: { 'x-admin-token': trimmed },
      });
      const payload = (await res.json().catch(() => ({}))) as { error?: string };
      if (res.status === 202) {
        setMessage('Deploy triggered.');
      } else if (res.status === 401) {
        setMessage('Wrong token.');
      } else if (res.status === 429) {
        setMessage('Too many attempts. Try again later.');
      } else {
        setMessage(payload.error || `Error ${res.status}`);
      }
    } catch {
      setMessage('Network error.');
    } finally {
      setBusy(false);
      setToken('');
    }
  }

  return (
    <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5 text-slate-400" />
          <span>Production deployment hook (admin token required)</span>
        </span>
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#050811] text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-[#00D9FF] transition cursor-pointer"
        >
          {open ? 'Hide Admin' : 'Admin'}
        </button>
      </div>

      {open && (
        <form onSubmit={handleTriggerDeploy} className="flex flex-wrap items-center gap-2.5">
          <label htmlFor="admin-deploy-token" className="sr-only">
            Admin token
          </label>
          <input
            id="admin-deploy-token"
            type="password"
            autoComplete="off"
            placeholder="Admin token"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="min-h-[38px] flex-1 min-w-[200px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#050811] text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00D9FF]"
          />
          <button
            type="submit"
            disabled={busy || !token.trim()}
            className="min-h-[38px] px-4 py-1.5 rounded-lg border border-cyan-500/50 bg-cyan-500/10 text-xs font-bold text-indigo-700 dark:text-[#00D9FF] hover:bg-cyan-500/20 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
          >
            {busy ? 'Working…' : 'Trigger deploy'}
          </button>
          {message && (
            <span role="status" className="text-xs font-mono text-slate-700 dark:text-slate-300">
              {message}
            </span>
          )}
        </form>
      )}
    </div>
  );
}

export function SystemHealthCard() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadHealth = useCallback(async (signal?: AbortSignal) => {
    setRefreshing(true);
    try {
      const response = await fetch('/api/health', { signal, cache: 'no-store' });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const json = (await response.json()) as HealthResponse;
      setHealth(json);
      setError(false);
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setError(true);
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadHealth(controller.signal);
    const interval = setInterval(() => {
      void loadHealth();
    }, 30_000);
    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, [loadHealth]);

  return (
    <section
      id="health"
      aria-labelledby="health-heading"
      className="rounded-2xl border border-slate-200 dark:border-slate-800 black:border-neutral-800 bg-white dark:bg-[#0B0F19] black:bg-[#0a0a0a] p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#00D9FF]" />
          <h2 id="health-heading" className="text-lg font-bold text-slate-950 dark:text-white">
            System Health
          </h2>
        </div>

        <button
          type="button"
          onClick={() => void loadHealth()}
          disabled={refreshing}
          className="min-h-[34px] px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#050811] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#00D9FF] inline-flex items-center gap-1.5 cursor-pointer transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <p className="text-xs font-mono text-rose-600 dark:text-rose-400">
          Health API unreachable right now. Retry in a moment.
        </p>
      )}

      {!health && !error && (
        <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
          Checking live endpoints…
        </p>
      )}

      {health && (
        <>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3" aria-live="polite">
            {health.checks.map((item) => (
              <li
                key={item.name}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050811] px-4 py-3 text-xs"
              >
                <span className="font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                  <span>{item.name}</span>
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full border font-mono text-[11px] font-semibold ${STATE_CLASSES[item.state]}`}
                >
                  {STATE_LABEL[item.state]}
                  {typeof item.ms === 'number' && item.ms > 0 ? ` · ${item.ms}ms` : ''}
                </span>
              </li>
            ))}
          </ul>

          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            Live check from /api/health at {new Date(health.checkedAt).toLocaleTimeString()} · Refreshes every 30s
          </p>
        </>
      )}

      <AdminDeployControl />
    </section>
  );
}
