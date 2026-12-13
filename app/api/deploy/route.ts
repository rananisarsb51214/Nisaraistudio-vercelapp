import { NextRequest, NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// Best-effort sliding-window limiter per server instance
const hits = new Map<string, number[]>();
const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 5;
const MAX_TRACKED_IPS = 500;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  if (hits.size > MAX_TRACKED_IPS) {
    for (const [key, timestamps] of hits.entries()) {
      const valid = timestamps.filter((t) => now - t < WINDOW_MS);
      if (valid.length === 0) hits.delete(key);
      else hits.set(key, valid);
    }
  }

  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= LIMIT) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  return false;
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length === 0 || bufA.length !== bufB.length) {
    return false;
  }
  return timingSafeEqual(bufA, bufB);
}

function isValidVercelHookUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'api.vercel.com' &&
      parsed.pathname.startsWith('/v1/integrations/deploy/')
    );
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  const adminToken = (process.env.ADMIN_TOKEN || '').trim();
  const deployHookUrl = (process.env.VERCEL_DEPLOY_HOOK_URL || '').trim();

  if (!adminToken || !deployHookUrl || !isValidVercelHookUrl(deployHookUrl)) {
    return NextResponse.json({ error: 'Deploy not configured' }, { status: 503 });
  }

  const forwardedFor = req.headers.get('x-forwarded-for') || 'unknown';
  const clientIp = forwardedFor.split(',')[0].trim() || 'unknown';

  if (isRateLimited(clientIp)) {
    return NextResponse.json({ error: 'Too many attempts' }, { status: 429 });
  }

  const providedToken = (req.headers.get('x-admin-token') || '').trim();
  if (!safeEqual(providedToken, adminToken)) {
    console.warn('deploy: unauthorized attempt', clientIp);
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const response = await fetch(deployHookUrl, {
      method: 'POST',
      cache: 'no-store',
    });

    if (!response.ok) {
      throw new Error(`Deploy hook responded with HTTP ${response.status}`);
    }

    console.info('deploy: triggered by', clientIp);
    return NextResponse.json({ ok: true }, { status: 202 });
  } catch (error) {
    console.error('deploy: hook failed', error);
    return NextResponse.json({ error: 'Deploy hook failed' }, { status: 502 });
  }
}
