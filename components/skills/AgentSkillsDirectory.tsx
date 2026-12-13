'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Search,
  Sparkles,
  Terminal,
} from 'lucide-react';
import {
  AGENT_SKILLS_LIST,
  NISAR_GITHUB_URL,
  NISAR_STUDIO_LIVE_URL,
  SKILL_MARKDOWN_BUNDLE,
  SOCIAL_LAUNCH_SNIPPET,
} from '@/lib/seo/skills-catalog';

export function AgentSkillsDirectory() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [copiedId, setCopiedId] = useState<'markdown' | 'social' | null>(null);

  const categories = ['All', ...Array.from(new Set(AGENT_SKILLS_LIST.map((s) => s.category)))];

  const filtered = AGENT_SKILLS_LIST.filter((skill) => {
    if (category !== 'All' && skill.category !== category) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      skill.name.toLowerCase().includes(q) ||
      skill.summary.toLowerCase().includes(q) ||
      skill.category.toLowerCase().includes(q) ||
      skill.tags.some((t) => t.toLowerCase().includes(q))
    );
  });

  async function handleCopy(kind: 'markdown' | 'social', text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(kind);
      setTimeout(() => setCopiedId(null), 2200);
    } catch {
      setCopiedId(null);
    }
  }

  return (
    <div className="space-y-10">
      {/* Search & Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-xl">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter skills (e.g. SEO, Coding, Backlink, Hashtag, Prompt)..."
            className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-indigo-500/30 bg-white dark:bg-[#0D1322] text-sm text-slate-950 dark:text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#00D9FF]"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                category === cat
                  ? 'bg-[#6366F1] text-white'
                  : 'bg-white dark:bg-[#0D1322] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-cyan-500/50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Skills Grid */}
      {filtered.length === 0 ? (
        <div className="py-12 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 bg-white dark:bg-[#0D1322]">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            No skills matched &ldquo;{query}&rdquo;.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((skill) => (
            <article
              key={skill.id}
              className="rounded-2xl border border-slate-200 dark:border-indigo-500/25 hover:border-[#00D9FF] bg-white dark:bg-[#0D1322] black:bg-[#0a0a0a] p-6 flex flex-col justify-between gap-5 transition"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs font-mono">
                  <span className="text-indigo-700 dark:text-[#00D9FF] font-semibold">
                    {skill.category}
                  </span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                    Live Skill
                  </span>
                </div>

                <h2 className="text-lg font-bold text-slate-950 dark:text-white">
                  {skill.name}
                </h2>

                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {skill.summary}
                </p>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {skill.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-slate-100 dark:bg-[#050811] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between gap-3 text-xs font-semibold">
                <Link
                  href={`/tools/${skill.toolSlug}`}
                  className="text-indigo-700 dark:text-[#00D9FF] inline-flex items-center gap-1 hover:underline"
                >
                  <span>Run in Studio</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <a
                  href={skill.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-600 dark:text-slate-400 hover:text-[#00D9FF] inline-flex items-center gap-1 font-mono text-[11px]"
                >
                  <span>Live URL</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Copyable Skill Markdown & Social Launch Snippets */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-[#00D9FF]/25 bg-white dark:bg-[#0B0F19] black:bg-[#0a0a0a] p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-mono font-semibold text-indigo-700 dark:text-[#00D9FF] inline-flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5" />
                <span>Markdown Directory Skill</span>
              </p>
              <h3 className="text-base font-bold text-slate-950 dark:text-white mt-0.5">
                Nisar AI Studio — Super AI Tool Box Links
              </h3>
            </div>
            <button
              type="button"
              onClick={() => void handleCopy('markdown', SKILL_MARKDOWN_BUNDLE)}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#00D9FF] to-[#6366F1] text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
            >
              {copiedId === 'markdown' ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedId === 'markdown' ? 'Copied' : 'Copy Markdown'}</span>
            </button>
          </div>
          <pre className="max-h-64 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050811] p-4 text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed font-mono">
            {SKILL_MARKDOWN_BUNDLE}
          </pre>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-[#6366F1]/25 bg-white dark:bg-[#0B0F19] black:bg-[#0a0a0a] p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-mono font-semibold text-indigo-700 dark:text-[#22D3EE] inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Social &amp; GitHub Launch Post</span>
              </p>
              <h3 className="text-base font-bold text-slate-950 dark:text-white mt-0.5">
                Ready-to-Share Tool Box Announcement
              </h3>
            </div>
            <button
              type="button"
              onClick={() => void handleCopy('social', SOCIAL_LAUNCH_SNIPPET)}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#050811] text-slate-900 dark:text-[#22D3EE] hover:border-[#00D9FF] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
            >
              {copiedId === 'social' ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedId === 'social' ? 'Copied' : 'Copy Post'}</span>
            </button>
          </div>
          <pre className="max-h-64 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050811] p-4 text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed font-mono">
            {SOCIAL_LAUNCH_SNIPPET}
          </pre>
        </div>
      </section>

      {/* Open Source Footer Callout */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B0F19] black:bg-[#0a0a0a] p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-base font-bold text-slate-950 dark:text-white">
            Open Source &amp; Live Deployment Links
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Access the Super AI Tool Box live deployment or inspect repositories on GitHub.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
          <a
            href={NISAR_GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#050811] text-slate-900 dark:text-white hover:border-[#00D9FF] inline-flex items-center gap-1.5 transition"
          >
            <span>GitHub Open Source</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <a
            href={`${NISAR_STUDIO_LIVE_URL}/tools`}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#00D9FF] to-[#6366F1] text-slate-950 font-bold inline-flex items-center gap-1.5 transition"
          >
            <span>All AI Tools</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
