// ---- Registered Business Identity ----

/**
 * The single source of truth for who operates this service.
 *
 * Payment providers (the PH gateways Xendit, PayMongo, Maya, Dragonpay, and
 * Paddle) run a KYC audit of the public website during merchant activation, and they compare what is published
 * here against the SEC/DTI certificate. Before this const existed the entity
 * name was hardcoded in six places in three different spellings, and the
 * published contact addresses included three mailboxes that reject at SMTP.
 *
 * RULES for editing this block:
 *  - `legalName` must match the certificate EXACTLY — casing and punctuation
 *    included. It is not a display string; do not restyle it.
 *  - Every address here must be a mailbox that actually receives mail. A
 *    published address that bounces is worse than no address at all: it reads
 *    as an abandoned or fictitious business.
 *  - Nothing may reference an app store listing that does not exist.
 */
export const businessInfo = {
  /** Exact registered name as it appears on the certificate. */
  legalName: 'LIBERTASIAN INC.',
  /** Consumer-facing product name. Not the legal entity. */
  tradeName: 'LIBERTASIAN',
  foundedYear: 2026,
  /** Where the QR code on the BIR Registration Seal Badge points. */
  birVerifyUrl: 'https://verify.bir.gov.ph/correspondence/421feffbc8dd494da5f237e047ddbe55',
  address: {
    street: '25X Sunbird Street, Southview Homes Subdivision',
    city: 'Cagayan de Oro City',
    province: 'Misamis Oriental',
    postalCode: '9000',
    country: 'Philippines',
    /** Single-line form for inline prose. */
    full:
      '25X Sunbird Street, Southview Homes Subdivision, Cagayan de Oro City, ' +
      'Misamis Oriental 9000, Philippines',
  },
  /** Monitored daily. */
  email: 'support@libertasian.com',
  /**
   * Two forms, deliberately. `phone` is the unspaced E.164 value that belongs
   * in a `tel:` href — spaces there make the link unreliable on some dialers.
   * `phoneDisplay` is the grouped form humans read. Render `phoneDisplay`,
   * link `phone`; never swap them.
   */
  phone: '+639563659471',
  phoneDisplay: '+63 956 365 9471',
  /**
   * Data Protection Officer under RA 10173. `dpo@libertasian.com` is an active
   * mailbox — confirmed by SMTP RCPT probe against both mx1 and mx2
   * .privateemail.com on 2026-09-20 (250 Ok, with a random control address
   * proving there is no catch-all) and by the account owner. It replaced a
   * free-mail address, which reads to a merchant-KYC reviewer as a registered
   * corporation with no corporate privacy contact.
   *
   * This single constant feeds every Data Privacy Act contact line the site
   * publishes — /privacy, /contact, /about, /account-deletion and
   * /restore-account all read it. Change it here, nowhere else.
   */
  dpo: {
    name: 'Jecar John Esling',
    email: 'dpo@libertasian.com',
  },
  /**
   * How paid plans are bought. Text only: card-network and wallet logos would
   * come from their owners' CDNs, which our CSP (`img-src 'self' data: blob:`)
   * blocks, and a broken logo reads as a checkout that does not work.
   *
   * Since 2026-12-13 there is no web subscription checkout (WEB_CHECKOUT_ENABLED=false);
   * since 2026-12-21 the site sells prepaid passes instead (see `webPasses`).
   * Paddle declined the account because the product is legal software, and
   * the PH gateways never activated, so self-serve plans are sold only as
   * in-app subscriptions through Apple and Google, who are the seller of
   * record, charge the buyer, and handle cancellation and their refunds.
   * Team and Enterprise have no store product (see STORE_PRODUCT_MAP in the
   * API) and are arranged and invoiced directly.
   *
   * `googlePlayMethods` is what Google Play lists for the Philippines
   * (support.google.com/googleplay/answer/2651410, PH version, read
   * 2026-12-13). Apple's methods vary by Apple Account, so none are named.
   */
  billing: {
    stores: ['the App Store', 'Google Play'],
    storePlans: ['Edu', 'Pro'],
    invoicedPlans: ['Team', 'Enterprise'],
    googlePlayMethods: ['credit and debit cards', 'GCash', 'PayMaya', 'ShopeePay', 'PayPal'],
    /**
     * Prepaid passes sold on libertasian.com itself (decision 2026-12-21).
     * One payment buys a fixed period of Edu or Pro; nothing renews or is
     * charged again. Prices match the App Store (`storePrices.*.appStore`).
     * Payments go through PayPal (Philippine business account opened
     * 2026-12-23 after Xendit and HitPay both declined onboarding). Whether
     * payment is open is not set here: the checkout asks the API
     * (GET /web-passes/availability, driven by WEB_PASS_CHECKOUT_ENABLED and
     * the PayPal credentials), and while it is closed the pay step says so
     * instead of taking a payment. PayPal takes cards and PayPal balances only: no
     * GCash, Maya or QR Ph, so those are not listed here.
     */
    webPasses: {
      processor: 'PayPal',
      methods: ['Visa and Mastercard cards', 'a PayPal account'],
      durationDays: { monthly: 30, annual: 365 },
      refundWindowDays: 7,
    },
    appleRefundUrl: 'https://reportaproblem.apple.com',
    cancelIos: 'Settings → your name → Subscriptions on your iPhone or iPad',
    cancelAndroid: 'Google Play → profile icon → Payments & subscriptions → Subscriptions',
    /**
     * Philippine storefront prices in whole pesos, as set in App Store Connect
     * and the Play Console. The pricing page shows these for the store plans
     * instead of the `plans` table, because the store price is what the
     * customer actually pays. They differ by store: Play adds 12% VAT to the
     * entered price and rounds to ₱50 steps, so it cannot hit ₱1,990 exactly.
     * Change a price in the console first, then here.
     */
    storePrices: {
      edu: {
        monthly: { appStore: 499, googlePlay: 500 },
        annual: { appStore: 4990, googlePlay: 5000 },
      },
      pro: {
        monthly: { appStore: 1990, googlePlay: 2000 },
        annual: { appStore: 19990, googlePlay: 20000 },
      },
    },
  },
  /**
   * How the product reaches the buyer.
   *
   * A gateway reviewer works through a fulfilment checklist written for
   * physical goods, and silence on the question is scored as an unanswered
   * item, not as "not applicable". Saying plainly that there is no shipment
   * and that access opens on payment closes it.
   */
  fulfillment: {
    /** No physical shipment. Nothing is ever posted to a customer. */
    isDigital: true,
    /** Elapsed time between a successful charge and usable access. */
    accessGrantedAt: 'immediately on successful payment',
    /** Where the thing purchased is actually consumed. */
    channels: ['libertasian.com', 'the LIBERTASIAN mobile app'],
  },
} as const;

// ---- Homepage Content Types ----

export interface HomepageContent {
  hero: {
    tagline: string;
    headline: string;
    headlineAccent: string;
    description: string;
    primaryCta: { text: string; href: string };
    secondaryCta: { text: string; href: string };
    finePrint: string;
    /** Warm-editorial redesign overrides — optional, render only on the new homepage. */
    warm?: {
      headlineTop: string;
      headlineBottom: string;
      speechBubble: string;
      body: string;
      primaryCta?: { text: string; href: string };
      secondaryCta?: { text: string; href: string };
    };
  };
  /** Warm-editorial stats strip (4 numbered tiles, ink background). */
  stats?: {
    items: Array<{ value: string; label: string }>;
  };
  /** Warm-editorial study picker (4 subject cards). */
  studyPicker?: {
    sectionTitle: string;
    sectionLinkText: string;
    sectionLinkHref: string;
    items: Array<{
      label: string;
      count: string;
      tone: 'accent' | 'cream' | 'ink' | 'accentSoft';
      /** SVG path-data keyword routing to one of the inline glyphs. */
      glyph: 'gavel' | 'scales' | 'book' | 'hardhat';
    }>;
  };
  /** Warm-editorial numbered features accordion (01-05). */
  featuresAccordion?: {
    eyebrow: string;
    sectionTitleLine1: string;
    sectionTitleLine2: string;
    sectionTitleLine3: string;
    items: Array<{
      number: string;
      label: string;
      detail: string;
      openByDefault?: boolean;
    }>;
    preview: {
      eyebrow: string;
      headline: string;
      body: string;
      progress: number[];
      ctaText: string;
      badgeText: string;
    };
  };
  /** Warm-editorial contributors row (4 gradient placeholder cards). */
  contributors?: {
    eyebrow: string;
    sectionTitleLine1: string;
    sectionTitleLine2: string;
    items: Array<{
      name: string;
      role: string;
      tone: 'sage' | 'plum' | 'warm' | 'cool';
    }>;
    ctaText: string;
    ctaHref: string;
  };
  /** Warm-editorial signup form (cream3 panel with chips). */
  signupForm?: {
    headlineLine1: string;
    headlineAccent: string;
    body: string;
    nameLabel: string;
    emailLabel: string;
    stageLabel: string;
    stages: string[];
    subjectsLabel: string;
    subjects: string[];
    ctaText: string;
    ctaHref: string;
    finePrint: string;
  };
  /** @deprecated Replaced by `featuresAccordion`. Optional — no longer shipped in defaults or rendered by the public homepage. */
  features?: {
    sectionTitle: string;
    sectionSubtitle: string;
    items: Array<{ title: string; description: string; icon: string }>;
  };
  /** @deprecated Removed from the warm-editorial public landing. Optional for forward-compat with legacy stored content. */
  differentiators?: {
    sectionTitle: string;
    sectionSubtitle: string;
    items: Array<{ capability: string; libertasian: boolean; others: string; note: string }>;
  };
  /** @deprecated Removed from the warm-editorial public landing. Optional for forward-compat with legacy stored content. */
  trust?: {
    sectionTitle: string;
    sectionSubtitle: string;
    items: Array<{ title: string; description: string }>;
  };
  /** @deprecated Removed from the warm-editorial public landing. Optional for forward-compat with legacy stored content. */
  personas?: {
    sectionTitle: string;
    sectionSubtitle: string;
    items: Array<{ title: string; plan: string; price: string; features: string[] }>;
  };
  /** @deprecated Removed from the warm-editorial public landing. Optional for forward-compat with legacy stored content. */
  cta?: {
    headline: string;
    description: string;
    primaryCta: { text: string; href: string };
    secondaryCta: { text: string; href: string };
  };
  disclaimer: string;
  footer: {
    brandDescription: string;
    contactEmail: string;
    productLinks: Array<{ label: string; href: string }>;
    legalLinks: Array<{ label: string; href: string }>;
    /** Warm-editorial footer — optional extra columns. */
    companyLinks?: Array<{ label: string; href: string }>;
    tagline?: string;
  };
}

// ---- Default Content (mirrors original hardcoded values) ----

export const DEFAULT_HOMEPAGE_CONTENT: HomepageContent = {
  hero: {
    tagline: 'Philippine Legal AI Platform',
    headline: 'Legal research,',
    headlineAccent: 'reimagined.',
    description:
      'AI-powered search, case digest generation, camera scan-to-digest, bar review tools, and a full practice workspace. Built exclusively for Philippine law. Grounded in authoritative sources. Private by default.',
    primaryCta: { text: 'Get Started Free', href: '/auth/callback?mode=register' },
    secondaryCta: { text: 'View Plans', href: '/pricing' },
    finePrint: 'Free plan includes corpus access, 15 AI credits, and basic search. No credit card required.',
    warm: {
      headlineTop: 'LAW YOU CAN,',
      headlineBottom: 'ACTUALLY READ!',
      speechBubble:
        'Over 47,000 Supreme Court decisions and 1,500+ bar exam questions — written for Filipino law students and lawyers.',
      body:
        'LIBERTASIAN is a friendly legal research library built for Filipino law students and practitioners. Plain-language digests, codals, and bar drills — in one place.',
      primaryCta: { text: 'Start reading — free →', href: '/auth/callback?mode=register' },
      secondaryCta: { text: 'See pricing', href: '/pricing' },
    },
  },
  stats: {
    // Two tiles were removed 2026-08-05, both for asserting something no
    // source supports — exactly what a gateway KYC audit flags:
    //   "100+ Law schools" — there is no schools or universities table, and
    //     prod holds 25 users across 21 orgs and 3 distinct email domains.
    //   "4.9★ App store"   — a third-party rating for a listing that does not
    //     exist. App Store search and a bundleId lookup for com.libertasian.app
    //     both return 0 results; Play returns 404.
    //
    // Their replacements are counted from the production database (2026-08-05):
    // 97 bar sittings and 68,849 indexed sections. Both are stated at or below
    // the measured figure — never round a claim UP past what you can show.
    //
    // The year range is measured too (2026-09-12). The bar corpus spans 13
    // distinct years — 2006-2018 except 2011, plus 2022 — not 1953–2024, which
    // claimed 72 years we have never held. A range is a claim like any other:
    // state the years the corpus actually covers.
    items: [
      // Measured 2026-12-20: 47,507 published decisions in legal_documents.
      { value: '47,000+', label: 'SC decisions' },
      { value: '1,500+', label: 'Bar exam Qs' },
      { value: '97', label: 'Bar sittings, 2006–2022' },
      { value: '68,000+', label: 'Sections indexed' },
    ],
  },
  studyPicker: {
    sectionTitle: 'What are you studying?',
    sectionLinkText: 'See all 8 bar subjects →',
    // study-picker.tsx renders this href FIVE times — once for the section link
    // and once per subject card. It pointed at /bar-exams, a dashboard route
    // that 307s an anonymous visitor to /login, so five of the landing page's
    // most clickable links dead-ended at a login wall for anyone evaluating the
    // site. Same remedy as the footer's "Bar Exams" entry: send marketing
    // traffic to the features section and leave the dashboard route private.
    sectionLinkHref: '/#features',
    items: [
      { label: 'Political Law', count: 'Constitution + Admin', tone: 'accent', glyph: 'gavel' },
      { label: 'Civil Law', count: 'Persons · Property · Obligations', tone: 'cream', glyph: 'scales' },
      { label: 'Criminal Law', count: 'RPC + special penal laws', tone: 'ink', glyph: 'book' },
      { label: 'Labor Law', count: 'Labor Code + jurisprudence', tone: 'accentSoft', glyph: 'hardhat' },
    ],
  },
  featuresAccordion: {
    eyebrow: '§ Features',
    sectionTitleLine1: "Everything you'd",
    sectionTitleLine2: 'highlight, already',
    sectionTitleLine3: 'highlighted.',
    items: [
      {
        number: '01',
        label: 'PAST BAR EXAMS',
        detail:
          '97 sittings, 1,536 questions from 2006–2022 with AI-generated ALAC answers for paid users.',
        openByDefault: true,
      },
      {
        number: '02',
        label: 'CASE DIGESTS',
        detail:
          '47,000+ Philippine Supreme Court decisions, many with DFIR digests — facts, issues, ruling, doctrine, and provenance.',
      },
      {
        number: '03',
        label: 'CODAL READER',
        detail:
          'The Civil Code, Revised Penal Code, Labor Code, Family Code, Tax Code, the 1987 Constitution, and the Rules of Court — organized by bar subject with cross-references.',
      },
      {
        number: '04',
        label: 'AI STUDY ASSISTANT',
        detail:
          'Chat and Q&A on whatever you are reading. Sourced answers only — never fabrications.',
      },
      {
        number: '05',
        label: 'MOBILE APPS',
        detail:
          'iOS and Android. Camera scan-to-digest. Offline codal cache. Sync everything.',
      },
    ],
    preview: {
      eyebrow: 'BAR PREP · MOCK DRILL',
      headline: "You're 68% on Remedial.",
      body:
        'Civil procedure outlines are your weak spot. We have queued 20 questions and a 6-min refresher.',
      progress: [1, 1, 1, 1, 1, 0, 0, 1, 1, 0],
      ctaText: 'Start drill →',
      badgeText: 'NEW! Adaptive plans',
    },
  },
  contributors: {
    eyebrow: '§ Writers',
    sectionTitleLine1: 'Real humans.',
    sectionTitleLine2: 'Citations included.',
    items: [
      { name: 'Editorial Lead', role: 'Civil Law', tone: 'sage' },
      { name: 'Bar Coach', role: 'Remedial Law', tone: 'plum' },
      { name: 'Senior Reviewer', role: 'Constitutional Law', tone: 'warm' },
      { name: 'Labor Editor', role: 'Labor & Tax', tone: 'cool' },
    ],
    ctaText: 'Meet the editorial team',
    ctaHref: '/blog',
  },
  signupForm: {
    headlineLine1: 'Start your free',
    headlineAccent: 'study plan',
    body:
      'Tell us what you are studying. We will queue your first five reads, line up the right bar drills, and stay out of your way.',
    nameLabel: 'Your name',
    emailLabel: 'Email',
    stageLabel: 'What stage are you at?',
    stages: ['1st year', '2nd year', '3rd year', '4th year', 'Bar reviewee', 'Practicing', 'Just curious'],
    subjectsLabel: 'Subjects you care about',
    subjects: [
      'Political Law',
      'Civil Law',
      'Criminal Law',
      'Labor Law',
      'Taxation',
      'Mercantile Law',
      'Remedial Law',
      'Legal Ethics',
    ],
    ctaText: "Build my study plan — it's free →",
    ctaHref: '/auth/callback?mode=register',
    finePrint: 'No credit card. Cancel any time. We respect the Data Privacy Act.',
  },
  disclaimer:
    'LIBERTASIAN provides AI-powered legal research tools for informational purposes only. AI outputs are not legal advice and do not create an attorney-client relationship. Always consult a qualified Philippine lawyer for legal matters. The practice of law in the Philippines is reserved for members of the Philippine Bar.',
  footer: {
    brandDescription: 'Philippine Legal AI Platform. Democratizing access to legal knowledge.',
    contactEmail: businessInfo.email,
    productLinks: [
      // "Bar Exams" pointed at /bar-exams, which lives under app/(dashboard)/
      // and 307s an anonymous visitor to /login — a dead link for anyone
      // auditing the site. The dashboard route stays private; the marketing
      // link goes to the features section like its three siblings.
      { label: 'Bar Exams', href: '/#features' },
      { label: 'Case Digests', href: '/#features' },
      { label: 'Codal Reader', href: '/#features' },
      { label: 'AI Study Assistant', href: '/#features' },
      // Both app links were removed 2026-08-05 because neither listing existed,
      // and a payment-gateway KYC reviewer flagged the site for advertising
      // apps you could not download. iOS went live 2026-08-28 and is back below.
      //
      // Android went live on Google Play 2026-11-22 and is back as well. Both
      // links point at real, verified listing URLs — never a /#features
      // placeholder, which is what caused the flag.
      { label: 'iOS App', href: 'https://apps.apple.com/app/libertasian/id6788971669' },
      { label: 'Android App', href: 'https://play.google.com/store/apps/details?id=com.libertasian.app' },
    ],
    legalLinks: [
      { label: 'Terms of Service', href: '/terms' },
      { label: 'Privacy Policy', href: '/privacy' },
      { label: 'Refund Policy', href: '/refund-policy' },
      { label: 'Contact', href: '/contact' },
    ],
    companyLinks: [
      { label: 'Blog', href: '/blog' },
      { label: 'Pricing', href: '/pricing' },
      { label: 'About', href: '/about' },
      { label: 'Facebook', href: 'https://www.facebook.com/libertasian' },
    ],
    tagline: 'A friendly Philippine legal research library. Not legal advice — but a great place to start.',
  },
};

// ---- Deep Merge Utility ----

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function deepMerge<T>(defaults: T, overrides: Partial<T>): T {
  const result = { ...defaults } as Record<string, unknown>;

  for (const key of Object.keys(overrides as Record<string, unknown>)) {
    const defaultVal = (defaults as Record<string, unknown>)[key];
    const overrideVal = (overrides as Record<string, unknown>)[key];

    if (isPlainObject(defaultVal) && isPlainObject(overrideVal)) {
      result[key] = deepMerge(defaultVal, overrideVal);
    } else if (overrideVal !== undefined) {
      result[key] = overrideVal;
    }
  }

  return result as T;
}

// ---- Server-side Content Fetch ----

export async function getHomepageContent(): Promise<HomepageContent> {
  try {
    const apiUrl = process.env['NEXT_PUBLIC_API_URL'] || 'http://localhost:3001/api/v1';
    const res = await fetch(`${apiUrl}/site-content/homepage`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return DEFAULT_HOMEPAGE_CONTENT;
    const data = (await res.json()) as { success: boolean; data: { content: Partial<HomepageContent> } };
    if (!data.success || !data.data?.content) return DEFAULT_HOMEPAGE_CONTENT;
    return deepMerge(DEFAULT_HOMEPAGE_CONTENT, data.data.content);
  } catch {
    return DEFAULT_HOMEPAGE_CONTENT;
  }
}
