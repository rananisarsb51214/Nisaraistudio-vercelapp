export interface AgentSkillEntry {
  id: string;
  name: string;
  category: string;
  summary: string;
  toolSlug: string;
  liveUrl: string;
  tags: string[];
}

export const NISAR_STUDIO_LIVE_URL = 'https://nisaraistudio.vercel.app';
export const NISAR_GITHUB_URL = 'https://github.com/rananisarsb51214';

export const AGENT_SKILLS_LIST: AgentSkillEntry[] = [
  {
    id: 'ai-article-writer',
    name: 'AI Article Writer',
    category: 'Content & SEO',
    summary: 'Generate SEO-optimized long-form articles and blog posts with H1-H3 structure.',
    toolSlug: 'ai-article-writer',
    liveUrl: `${NISAR_STUDIO_LIVE_URL}/tools/ai-article-writer`,
    tags: ['SEO', 'Long-Form', 'Blogging'],
  },
  {
    id: 'seo-title-metadata',
    name: 'AI SEO Title & Metadata Generator',
    category: 'Content & SEO',
    summary: 'Craft high-CTR page titles, SERP meta descriptions, and Open Graph tags.',
    toolSlug: 'seo-title-metadata',
    liveUrl: `${NISAR_STUDIO_LIVE_URL}/tools/seo-title-metadata`,
    tags: ['Meta Tags', 'SERP CTR', 'Open Graph'],
  },
  {
    id: 'autonomous-coding-agent',
    name: 'Autonomous Coding Agent',
    category: 'Engineering & Code',
    summary: 'Build and debug Next.js, TypeScript, and Python features faster with typed outputs.',
    toolSlug: 'autonomous-coding-agent',
    liveUrl: `${NISAR_STUDIO_LIVE_URL}/tools/autonomous-coding-agent`,
    tags: ['Next.js', 'TypeScript', 'Python'],
  },
  {
    id: 'ai-code-reviewer',
    name: 'AI Code Reviewer & Optimizer',
    category: 'Engineering & Code',
    summary: 'Refactor code, spot security risks, and catch performance bottlenecks automatically.',
    toolSlug: 'ai-code-reviewer',
    liveUrl: `${NISAR_STUDIO_LIVE_URL}/tools/ai-code-reviewer`,
    tags: ['Refactoring', 'Performance', 'Audit'],
  },
  {
    id: 'backlink-auto-detect',
    name: 'Backlink Auto-Detect',
    category: 'SEO Intelligence',
    summary: 'Monitor and analyze dofollow, nofollow, and outbound backlink profiles in real time.',
    toolSlug: 'backlink-auto-detect',
    liveUrl: `${NISAR_STUDIO_LIVE_URL}/tools/backlink-auto-detect`,
    tags: ['Backlinks', 'Crawl Audit', 'Outreach'],
  },
  {
    id: 'affiliate-link-converter',
    name: 'Real-Time Affiliate Link Converter',
    category: 'Monetization',
    summary: 'Convert product URLs into tracked affiliate links with UTM tags and FTC disclosures.',
    toolSlug: 'affiliate-link-converter',
    liveUrl: `${NISAR_STUDIO_LIVE_URL}/tools/affiliate-link-converter`,
    tags: ['Affiliate', 'Tracking', 'Monetization'],
  },
  {
    id: 'hashtag-generator',
    name: 'Hashtag Generator',
    category: 'Social Growth',
    summary: 'Generate tiered high-reach, mid-competition, and niche hashtags for Reels, TikTok, and Shorts.',
    toolSlug: 'hashtag-generator',
    liveUrl: `${NISAR_STUDIO_LIVE_URL}/tools/hashtag-generator`,
    tags: ['TikTok', 'Reels', 'YouTube Shorts'],
  },
  {
    id: 'ai-image-prompt-engine',
    name: 'Visual Studio Prompt Engine',
    category: 'Design & Visuals',
    summary: 'Transform short concepts into studio-grade lighting, camera, and composition prompts.',
    toolSlug: 'ai-image-prompt-engine',
    liveUrl: `${NISAR_STUDIO_LIVE_URL}/tools/ai-image-prompt-engine`,
    tags: ['Visual Prompts', 'Thumbnails', 'Ad Creative'],
  },
  {
    id: 'youtube-script-writer',
    name: 'YouTube Script & Hook Writer',
    category: 'Video & YouTube',
    summary: 'Write retention-focused YouTube hooks, timestamped video scripts, B-roll cues, and CTAs.',
    toolSlug: 'youtube-script-writer',
    liveUrl: `${NISAR_STUDIO_LIVE_URL}/tools/youtube-script-writer`,
    tags: ['YouTube', 'Scripts', 'Retention Hooks'],
  },
  {
    id: 'prompt-generator',
    name: 'AI Prompt Engineer & Generator',
    category: 'Prompt Engineering',
    summary: 'Turn rough ideas into structured system prompts with strict guardrails and output formats.',
    toolSlug: 'prompt-generator',
    liveUrl: `${NISAR_STUDIO_LIVE_URL}/tools/prompt-generator`,
    tags: ['System Prompts', 'Agents', 'Optimization'],
  },
];

export const SKILL_MARKDOWN_BUNDLE = `## Live Web App: Nisar AI Studio — Super AI Tool Box

**Build Smarter. Automate Better. Create More.**

Try all 10+ production AI tools live on **[Nisar AI Studio](${NISAR_STUDIO_LIVE_URL})**:

- **[AI Article Writer](${NISAR_STUDIO_LIVE_URL}/tools/ai-article-writer)** — Generate SEO-optimized long-form articles and blog posts.
- **[AI SEO Title & Metadata Generator](${NISAR_STUDIO_LIVE_URL}/tools/seo-title-metadata)** — Craft high-CTR page titles and SERP meta descriptions.
- **[Autonomous Coding Agent](${NISAR_STUDIO_LIVE_URL}/tools/autonomous-coding-agent)** — Build and debug Next.js, TypeScript, and Python features faster.
- **[AI Code Reviewer & Optimizer](${NISAR_STUDIO_LIVE_URL}/tools/ai-code-reviewer)** — Refactor code and catch performance bottlenecks automatically.
- **[Backlink Auto-Detect](${NISAR_STUDIO_LIVE_URL}/tools/backlink-auto-detect)** — Monitor and analyze backlinks in real time.
- **[Real-Time Affiliate Link Converter](${NISAR_STUDIO_LIVE_URL}/tools/affiliate-link-converter)** — Convert product URLs into tracked affiliate links instantly.
- **[Hashtag Generator](${NISAR_STUDIO_LIVE_URL}/tools/hashtag-generator)** — Discover tiered hashtags for Reels, TikTok, and YouTube Shorts.
- **[Visual Studio Prompt Engine](${NISAR_STUDIO_LIVE_URL}/tools/ai-image-prompt-engine)** — Turn simple ideas into studio-grade visual prompts.
- **[YouTube Script & Hook Writer](${NISAR_STUDIO_LIVE_URL}/tools/youtube-script-writer)** — Write retention hooks, timestamped scripts, and B-roll cues.
- **[AI Prompt Engineer & Generator](${NISAR_STUDIO_LIVE_URL}/tools/prompt-generator)** — Build structured AI system prompts and guardrails.

Explore all tools: ${NISAR_STUDIO_LIVE_URL}/tools
GitHub Open Source: ${NISAR_GITHUB_URL}`;

export const SOCIAL_LAUNCH_SNIPPET = `Try Nisar AI Studio & Super AI Tool Box Live (Free Daily AI Credits):
${NISAR_STUDIO_LIVE_URL}

Build Smarter. Automate Better. Create More. Explore 10+ AI-powered tools for content creation, SEO, coding, and automation:
• AI Article Writer: ${NISAR_STUDIO_LIVE_URL}/tools/ai-article-writer
• SEO Title & Meta Generator: ${NISAR_STUDIO_LIVE_URL}/tools/seo-title-metadata
• Autonomous Coding Agent: ${NISAR_STUDIO_LIVE_URL}/tools/autonomous-coding-agent
• AI Code Reviewer & Optimizer: ${NISAR_STUDIO_LIVE_URL}/tools/ai-code-reviewer
• Backlink Auto-Detect: ${NISAR_STUDIO_LIVE_URL}/tools/backlink-auto-detect
• Affiliate Link Converter: ${NISAR_STUDIO_LIVE_URL}/tools/affiliate-link-converter
• Hashtag Generator: ${NISAR_STUDIO_LIVE_URL}/tools/hashtag-generator
• Visual Studio Prompt Engine: ${NISAR_STUDIO_LIVE_URL}/tools/ai-image-prompt-engine

GitHub Open Source: ${NISAR_GITHUB_URL}
All AI Tools: ${NISAR_STUDIO_LIVE_URL}/tools

#NisarAIStudio #SuperAIToolBox #AITools #SEO #NextJS #GeminiAI #Automation`;
