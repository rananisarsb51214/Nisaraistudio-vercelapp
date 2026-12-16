import { NextRequest } from 'next/server';
import { handleStreamingToolRequest } from '@/lib/ai/tool-stream';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  return handleStreamingToolRequest(req, {
    toolId: 'youtube-script-writer',
    systemInstruction:
      'You are an expert YouTube scriptwriter and retention strategist for Nisar AI Studio. Given a video topic, target audience, or product focus, generate: (1) 3 high-CTR video title options, (2) a punchy 0–15 second retention hook, (3) a timestamped structured script with B-roll/visual cues and spoken narration, and (4) a clear end-screen CTA + pinned comment suggestion.',
  });
}
