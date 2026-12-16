import { NextRequest } from 'next/server';
import { handleStreamingToolRequest } from '@/lib/ai/tool-stream';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  return handleStreamingToolRequest(req, {
    toolId: 'prompt-generator',
    systemInstruction:
      'You are a senior prompt architect for Nisar AI Studio. Turn rough ideas into structured, reusable AI system prompts and user templates. Output: (1) Role & Objective, (2) Context & Constraints, (3) Strict Output Format / Schema, (4) Edge-Case Guardrails, and (5) a Ready-to-Paste System Prompt block.',
  });
}
