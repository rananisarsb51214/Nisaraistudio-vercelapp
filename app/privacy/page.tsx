import type { Metadata } from 'next';
import Link from 'next/link';
import { Shield } from 'lucide-react';
import { ToolPageNav } from '@/components/tools/ToolPageNav';
import { BRAND_NAME, FOUNDER_INFO, SITE_URL } from '@/lib/seo/site-config';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: `Privacy Policy for ${BRAND_NAME}, covering authentication, Firestore data storage, Google OAuth scopes, analytics, and advertising disclosures.`,
  alternates: { canonical: '/privacy' },
  openGraph: {
    title: `Privacy Policy | ${BRAND_NAME}`,
    url: `${SITE_URL}/privacy`,
  },
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#050811] black:bg-black text-slate-950 dark:text-slate-100 black:text-neutral-100 transition-colors duration-150">
      <ToolPageNav />
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
        <header className="space-y-3 border-b border-slate-200 dark:border-slate-800 pb-6">
          <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-indigo-700 dark:text-[#00D9FF]">
            <Shield className="w-4 h-4" />
            <span>{BRAND_NAME} · Privacy &amp; Data Practices</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-950 dark:text-white">
            Privacy Policy
          </h1>
          <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Last updated: December 6, 2026
          </p>
        </header>

        <section className="space-y-6 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <div className="space-y-2">
            <h2 className="text-lg font-bold text-slate-950 dark:text-white">
              1. Information We Collect
            </h2>
            <p>
              When you sign in to {BRAND_NAME} using Google Authentication, we receive basic account
              identifiers such as your name, email address, and user ID so we can store your workspace
              projects, credit balances, saved chatbot sessions, and lead form inquiries in Firebase
              Firestore.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-bold text-slate-950 dark:text-white">
              2. Google OAuth &amp; YouTube Permissions
            </h2>
            <p>
              If you connect YouTube Upload inside Vibe Studio, {BRAND_NAME} requests permission to
              upload videos on your behalf. Your OAuth access token is kept strictly in browser memory
              for the active session, is never written to browser storage or database logs, and is
              cleared immediately when you sign out.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-bold text-slate-950 dark:text-white">
              3. Cookies &amp; Advertising
            </h2>
            <p>
              We use local browser storage to remember your selected UI theme (Light, Dark, or Black).
              Third-party vendors, including Google AdSense, may use cookies to serve ads based on a
              visitor&apos;s prior visits to this website or other websites. Users may manage or opt out
              of personalized advertising through Google&apos;s Ads Settings.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-bold text-slate-950 dark:text-white">
              4. Data Security &amp; Retention
            </h2>
            <p>
              Server-side API keys, payment webhook secrets, and deployment tokens remain strictly on the
              server and are never exposed to client browsers. You may request deletion of your saved
              workspace records at any time.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-bold text-slate-950 dark:text-white">
              5. Contact Information
            </h2>
            <p>
              {BRAND_NAME} is operated by {FOUNDER_INFO.name} ({FOUNDER_INFO.location}). For privacy or
              data questions, please reach out through our{' '}
              <Link href="/contact" className="text-indigo-700 dark:text-[#00D9FF] underline">
                Contact page
              </Link>
              .
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
