'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bot,
  FileText,
  Film,
  Layers,
  Share2,
  Video,
} from 'lucide-react';
import { SystemHealthCard } from './system-health-card';

interface EcosystemTool {
  name: string;
  desc: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ECOSYSTEM_TOOLS: EcosystemTool[] = [
  {
    name: 'Nexus Ultra Builder',
    desc: 'Enterprise AI website builder and SaaS platform for creating and managing responsive sites.',
    href: '/preview',
    icon: Layers,
  },
  {
    name: 'Nexus AI Builder',
    desc: 'Describe an app or workflow in plain words and generate production-ready components and copy.',
    href: '/tools',
    icon: Bot,
  },
  {
    name: 'Omni Poster',
    desc: 'Create social campaigns and publish across Facebook, TikTok, and Instagram with built-in SEO.',
    href: '/tools/social-copy-synthesizer',
    icon: Share2,
  },
  {
    name: 'YouTube Automation',
    desc: 'Video publishing workflow with resumable uploads, scheduled publishing, and affiliate links.',
    href: '/preview',
    icon: Video,
  },
  {
    name: 'Auto Reels Pro',
    desc: 'Short-form video hook and viral hashtag engine built for rapid social distribution.',
    href: '/tools/hashtag-generator',
    icon: Film,
  },
  {
    name: 'AI PDF & Article Toolkit',
    desc: 'Long-form AI content generation, structured outlines, and export-ready documentation tools.',
    href: '/tools/ai-article-writer',
    icon: FileText,
  },
];

export function EcosystemToolsSection() {
  return (
    <div className="w-full max-w-5xl space-y-8 pt-2">
      <section id="tools" aria-labelledby="ecosystem-tools-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-mono font-semibold text-indigo-700 dark:text-[#00D9FF]">
              Nexus Ultra Platforms Ecosystem
            </p>
            <h2
              id="ecosystem-tools-heading"
              className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white"
            >
              Connected Builders &amp; Automation Suite
            </h2>
          </div>
          <Link
            href="/tools"
            className="text-xs font-semibold text-indigo-700 dark:text-[#00D9FF] hover:underline inline-flex items-center gap-1"
          >
            <span>Browse all 10 AI Tools</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {ECOSYSTEM_TOOLS.map((tool) => {
            const Icon = tool.icon;
            return (
              <article
                key={tool.name}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 black:border-neutral-800 bg-white dark:bg-[#0D1322] black:bg-[#0a0a0a] p-5 flex flex-col justify-between gap-4 hover:border-[#00D9FF]/60 transition"
              >
                <div className="space-y-2.5">
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-[#00D9FF]/10 border border-indigo-200 dark:border-[#00D9FF]/30 flex items-center justify-center">
                    <Icon className="w-4 h-4 text-indigo-700 dark:text-[#00D9FF]" />
                  </div>
                  <h3 className="text-base font-bold text-slate-950 dark:text-white">
                    {tool.name}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {tool.desc}
                  </p>
                </div>

                <Link
                  href={tool.href}
                  className="text-xs font-semibold text-indigo-700 dark:text-[#00D9FF] inline-flex items-center gap-1 hover:underline w-fit"
                >
                  <span>Open tool</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </article>
            );
          })}
        </div>
      </section>

      <SystemHealthCard />

      <section
        id="about"
        aria-labelledby="ecosystem-about-heading"
        className="rounded-2xl border border-slate-200 dark:border-slate-800 black:border-neutral-800 bg-white dark:bg-[#0B0F19] black:bg-[#0a0a0a] p-6 space-y-2.5"
      >
        <h2
          id="ecosystem-about-heading"
          className="text-lg font-bold text-slate-950 dark:text-white"
        >
          About Nisar AI Studio
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          Nisar AI Studio is part of the Nexus Ultra Platforms ecosystem. It brings AI website builders,
          content automation, YouTube publishing, and persistent-memory AI agents together so creators
          and businesses share unified authentication, Firestore data, and automated deployment pipelines.
        </p>
        <div className="pt-2 flex flex-wrap items-center gap-4 text-xs font-semibold">
          <Link href="/skills" className="text-indigo-700 dark:text-[#00D9FF] hover:underline">
            Agent Skills Hub
          </Link>
          <Link href="/about" className="text-indigo-700 dark:text-[#00D9FF] hover:underline">
            Full Studio Overview
          </Link>
          <Link href="/guides/build-website-seo-meta-tags-ai" className="text-indigo-700 dark:text-[#00D9FF] hover:underline">
            SEO &amp; Website Builder Guide
          </Link>
          <Link href="/privacy" className="text-indigo-700 dark:text-[#00D9FF] hover:underline">
            Privacy Policy
          </Link>
          <Link href="/contact" className="text-indigo-700 dark:text-[#00D9FF] hover:underline">
            Contact Us
          </Link>
        </div>
      </section>
    </div>
  );
}
