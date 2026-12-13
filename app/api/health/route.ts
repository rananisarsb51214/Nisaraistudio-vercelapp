import { NextResponse } from 'next/server';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { checkRedisHealth } from '@/core/redis/redis-client';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type CheckState = 'up' | 'down' | 'not_configured';

interface HealthCheckItem {
  name: string;
  state: CheckState;
  ms?: number;
  detail?: string;
}

interface AppletFirebaseConfig {
  projectId?: string;
  firestoreDatabaseId?: string;
}

function readAppletFirebaseConfig(): AppletFirebaseConfig {
  try {
    const raw = readFileSync(path.join(process.cwd(), 'firebase-applet-config.json'), 'utf8');
    return JSON.parse(raw) as AppletFirebaseConfig;
  } catch {
    return {};
  }
}

async function timedFetch(
  url: string,
  init: RequestInit = {},
  timeoutMs = 4000
): Promise<{ status: number; ms: number }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const startedAt = Date.now();
  try {
    const response = await fetch(url, {
      ...init,
      signal: controller.signal,
      cache: 'no-store',
    });
    return { status: response.status, ms: Date.now() - startedAt };
  } finally {
    clearTimeout(timer);
  }
}

async function checkFirestore(): Promise<HealthCheckItem> {
  const fileConfig = readAppletFirebaseConfig();
  const projectCandidates = [
    process.env.FIREBASE_PROJECT_ID,
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    fileConfig.projectId,
  ];
  const projectId = projectCandidates
    .map((val) => (val || '').trim())
    .find((val) => /^[a-z0-9-]{4,30}$/.test(val));

  if (!projectId) {
    return { name: 'Firestore', state: 'not_configured' };
  }

  const dbCandidates = [
    process.env.FIREBASE_DATABASE_ID,
    process.env.NEXT_PUBLIC_FIREBASE_DATABASE_ID,
    fileConfig.firestoreDatabaseId,
    '(default)',
  ];
  const databaseId =
    dbCandidates
      .map((val) => (val || '').trim())
      .find((val) => /^(\(default\)|[a-z0-9-]{4,63})$/.test(val)) || '(default)';

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const startedAt = Date.now();
    try {
      const response = await fetch(
        `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(databaseId)}/documents/test/connection`,
        { signal: controller.signal, cache: 'no-store' }
      );
      const ms = Date.now() - startedAt;
      const bodyText = await response.text().catch(() => '');
      const serviceDisabled =
        bodyText.includes('ACCESS_DENIED') ||
        bodyText.includes('Permission denied on the service');
      const reachable =
        !serviceDisabled && (response.status === 200 || response.status === 403);
      return {
        name: 'Firestore',
        state: reachable ? 'up' : 'down',
        ms,
        detail: `HTTP ${response.status}`,
      };
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return { name: 'Firestore', state: 'down', detail: 'timeout or network error' };
  }
}

async function checkGitHub(): Promise<HealthCheckItem> {
  const repo = (process.env.GITHUB_REPO || '').trim();
  const token = (process.env.GITHUB_TOKEN || '').trim();

  const hasValidRepo = Boolean(repo && /^[\w.-]+\/[\w.-]+$/.test(repo));
  const url = hasValidRepo
    ? `https://api.github.com/repos/${repo}`
    : 'https://api.github.com/zen';

  try {
    const headers: Record<string, string> = {
      'User-Agent': 'nisar-ai-studio-health',
      Accept: 'application/vnd.github+json',
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await timedFetch(url, { headers });
    return {
      name: 'GitHub',
      state: res.status === 200 ? 'up' : 'down',
      ms: res.ms,
      detail: `HTTP ${res.status}`,
    };
  } catch {
    return { name: 'GitHub', state: 'down', detail: 'timeout or network error' };
  }
}

async function checkRedis(): Promise<HealthCheckItem> {
  const raw = (process.env.REDIS_URL || '').replace(/^["']|["']$/g, '').trim();
  if (!raw || (!raw.startsWith('redis://') && !raw.startsWith('rediss://'))) {
    return { name: 'Redis Queue', state: 'not_configured' };
  }

  const startedAt = Date.now();
  try {
    const status = await checkRedisHealth();
    return {
      name: 'Redis Queue',
      state: status === 'connected' ? 'up' : 'down',
      ms: Date.now() - startedAt,
      detail: status,
    };
  } catch {
    return { name: 'Redis Queue', state: 'down', detail: 'connection error' };
  }
}

export async function GET() {
  try {
    const checks: HealthCheckItem[] = [
      { name: 'API (Next.js)', state: 'up' },
      ...(await Promise.all([checkFirestore(), checkGitHub(), checkRedis()])),
    ];

    const active = checks.filter((c) => c.state !== 'not_configured');
    const overall = active.every((c) => c.state === 'up')
      ? 'ok'
      : active.some((c) => c.state === 'up')
        ? 'degraded'
        : 'down';

    return NextResponse.json(
      {
        overall,
        checkedAt: new Date().toISOString(),
        checks,
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 's-maxage=15, stale-while-revalidate=30',
        },
      }
    );
  } catch (error) {
    console.error('health: unexpected error', error);
    return NextResponse.json({ error: 'Health check failed' }, { status: 500 });
  }
}
