import type { Metadata } from 'next';
import Link from 'next/link';
import { ToolPageNav } from '@/components/tools/ToolPageNav';
import { AgentSkillsDirectory } from '@/components/skills/AgentSkillsDirectory';
import { BRAND_NAME, BRAND_TAGLINE, SITE_URL } from '@/lib/seo/site-config';
import { AGENT_SKILLS_LIST } from '@/lib/seo/skills-catalog';

const PAGE_URL = `${SITE_URL}/skills`;

export const metadata: Metadata = {
  title: 'Agent Skills Hub — Super AI Tool Box Skills & Workflows',
  description:
    'Browse and copy modular Nisar AI Studio Super AI Tool Box skills: AI Article Writer, SEO Title & Metadata, Autonomous Coding Agent, Code Reviewer, Backlink Auto-Detect, Affiliate Link Converter, Hashtag Generator, and Visual Studio Prompt Engine.',
  alternates: { canonical: '/skills' },
  openGraph: {
    title: `Agent Skills Hub | ${BRAND_NAME}`,
    description: BRAND_TAGLINE,
    url: PAGE_URL,
  },
};

export default function SkillsHubPage() {
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `${BRAND_NAME} Agent Skills Hub`,
    url: PAGE_URL,
    description:
      'Directory of live AI tools, agent skills, and shareable Super AI Tool Box workflows.',
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: AGENT_SKILLS_LIST.map((skill, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: skill.name,
        url: `${SITE_URL}/tools/${skill.toolSlug}`,
      })),
    },
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#070B14] black:bg-black text-slate-950 dark:text-slate-100 black:text-neutral-100 transition-colors duration-150">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <ToolPageNav />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-10">
        <header className="space-y-3 max-w-3xl">
          <p className="text-xs font-mono font-semibold text-indigo-700 dark:text-[#00D9FF]">
            {BRAND_NAME} · {BRAND_TAGLINE}
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-950 dark:text-white">
            Super AI Tool Box — Agent Skills Hub
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Explore all 10+ production AI skills across content creation, SEO, coding, backlinks,
            affiliate monetization, hashtags, and visual prompts—or copy the ready-to-share skill pack.
          </p>
          <div className="pt-1 flex flex-wrap items-center gap-3">
            <Link
              href="/tools"
              className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 dark:border-[#00D9FF]/30 bg-indigo-50/70 dark:bg-[#0B0F19] black:bg-[#0a0a0a] px-3.5 py-2 text-xs font-semibold text-indigo-700 dark:text-[#00D9FF] hover:opacity-90 transition"
            >
              <span>Open All 10 Interactive Tools &rarr;</span>
            </Link>
            <Link
              href="/preview"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B0F19] black:bg-[#0a0a0a] px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-[#00D9FF] transition"
            >
              <span>Launch Unified Dashboard</span>
            </Link>
          </div>
        </header>

        <AgentSkillsDirectory />
      </main>
    </div>
  );
}
