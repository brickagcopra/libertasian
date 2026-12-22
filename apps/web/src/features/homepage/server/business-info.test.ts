import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, it, expect } from 'vitest';

import { middleware } from '@/middleware';
import { businessInfo, DEFAULT_HOMEPAGE_CONTENT } from './homepage-content';

/**
 * Regression guard for the merchant-KYC audit.
 *
 * Xendit rejected our merchant activation with "some details in your business
 * proof (website/apps) are invalid or do not meet the requirements". Three
 * classes of defect caused it, and each one is cheap to reintroduce by hand:
 *
 *  1. the registered entity name published in three different spellings;
 *  2. contact addresses that reject at SMTP, so the published contact route
 *     was a dead end;
 *  3. public footer/nav links that 307 an anonymous visitor to /login, and
 *     links to app-store listings that do not exist.
 *
 * Every PH gateway (PayMongo, Maya, Dragonpay) runs the same checklist, so
 * these assertions outlive the Xendit application.
 */

/**
 * Mailboxes that reject at SMTP (450 unverified). Must never be published.
 *
 * Probed by SMTP RCPT against mx1 and mx2.privateemail.com on 2026-09-20,
 * repeated, with a random control address proving there is no catch-all:
 *
 *   dpo@libertasian.com     250 Ok — ACTIVE (it was not on 2026-08-05; removed
 *                           from this list, and now the published DPA contact)
 *   support@libertasian.com 250 Ok — ACTIVE, monitored daily
 *   legal@libertasian.com   450    — does not exist
 *   info@libertasian.com    450    — does not exist
 */
const DEAD_MAILBOXES = ['legal@libertasian.com', 'info@libertasian.com'];

/** Entity spellings that do not match the certificate. */
const WRONG_ENTITY_STRINGS = ['LIBERTASIAN Inc.', 'LIBERTASIAN, Inc.'];

function makeAnonymousRequest(pathname: string) {
  const url = new URL(`https://libertasian.com${pathname}`);
  return {
    nextUrl: url,
    url: url.toString(),
    cookies: { has: () => false, get: () => undefined },
  } as never;
}

function redirectsToLogin(pathname: string): boolean {
  const res = middleware(makeAnonymousRequest(pathname));
  if (res.status !== 307 && res.status !== 308) return false;
  const location = res.headers.get('location');
  return Boolean(location && new URL(location).pathname === '/login');
}

describe('businessInfo — registered identity', () => {
  it('publishes the entity name exactly as it appears on the certificate', () => {
    // All caps, no comma. Do not "fix" this to title case.
    expect(businessInfo.legalName).toBe('LIBERTASIAN INC.');
  });

  it('never carries one of the wrong entity spellings', () => {
    const serialized = JSON.stringify(businessInfo);
    for (const wrong of WRONG_ENTITY_STRINGS) {
      expect(serialized).not.toContain(wrong);
    }
  });

  it('publishes no mailbox that rejects at SMTP', () => {
    const serialized = JSON.stringify(businessInfo);
    for (const dead of DEAD_MAILBOXES) {
      expect(serialized).not.toContain(dead);
    }
  });

  it('carries a full registered address, a phone and a named DPO', () => {
    expect(businessInfo.address.full).toContain('Cagayan de Oro City');
    expect(businessInfo.address.full).toContain('Philippines');
    expect(businessInfo.dpo.name).not.toHaveLength(0);
    expect(businessInfo.dpo.email).toContain('@');
    expect(businessInfo.foundedYear).toBe(2026);
  });

  it('publishes the DPA contact on our own domain, never a free-mail provider', () => {
    // A registered corporation whose RA 10173 contact is a gmail.com address
    // is a merchant-KYC finding on every PH gateway's checklist. The address
    // must live on the domain the certificate names.
    expect(businessInfo.dpo.email).toMatch(/@libertasian\.com$/);
  });

  it('keeps the tel:-safe phone unspaced and the display phone grouped', () => {
    // The two must never be swapped: spaces in a tel: href are unreliable on
    // some dialers, and the unspaced form is the one humans misread.
    expect(businessInfo.phone).toMatch(/^\+63\d+$/);
    expect(businessInfo.phoneDisplay).toBe('+63 956 365 9471');
    expect(businessInfo.phoneDisplay.replace(/\s/g, '')).toBe(businessInfo.phone);
  });
});

describe('businessInfo — payment and fulfilment disclosures', () => {
  it('sells self-serve plans only through the app stores', () => {
    // There is no web checkout. Advertising card or wallet payment on the web
    // would describe a checkout that does not exist.
    expect(businessInfo.billing.stores).toEqual(['the App Store', 'Google Play']);
    expect(businessInfo.billing.storePlans).toEqual(['Edu', 'Pro']);
    expect(businessInfo.billing.invoicedPlans).toEqual(['Team', 'Enterprise']);
    expect(JSON.stringify(businessInfo)).not.toMatch(/paddle/i);
  });

  it('names GCash only as a Google Play method', () => {
    expect(businessInfo.billing.googlePlayMethods).toContain('GCash');
  });

  it('keeps the payment methods as text, never as image URLs', () => {
    // CSP pins img-src to 'self' data: blob:, so a card-network logo from a
    // remote CDN renders broken — which reads as a checkout that does not work.
    for (const method of businessInfo.billing.googlePlayMethods) {
      expect(method).not.toMatch(/https?:|\.svg|\.png|<img/i);
    }
  });

  it('states that the product is digital, with no shipment', () => {
    expect(businessInfo.fulfillment.isDigital).toBe(true);
    expect(businessInfo.fulfillment.accessGrantedAt).toContain('immediately');
  });

  it('names both delivery channels', () => {
    const channels = businessInfo.fulfillment.channels.join(' ');
    expect(channels).toContain('libertasian.com');
    expect(channels).toContain('mobile app');
  });
});

describe('footer links — KYC reachability', () => {
  const { footer } = DEFAULT_HOMEPAGE_CONTENT;
  const allLinks = [
    ...footer.productLinks,
    ...footer.legalLinks,
    ...(footer.companyLinks ?? []),
  ];

  it('routes every internal footer link to a page an anonymous visitor can read', () => {
    const walled = allLinks
      .map((l) => l.href)
      // Hash links resolve to '/', which is public; external links are not ours.
      .filter((href) => href.startsWith('/') && !href.startsWith('/#'))
      .filter((href) => redirectsToLogin(href));

    expect(walled).toEqual([]);
  });

  it('does not link the dashboard-only /bar-exams route', () => {
    expect(allLinks.map((l) => l.href)).not.toContain('/bar-exams');
  });

  // study-picker.tsx renders this one href five times (section link + 4 cards),
  // so a regression here puts five login-wall links on the landing page.
  it('does not send the homepage study picker into the auth wall', () => {
    const href = DEFAULT_HOMEPAGE_CONTENT.studyPicker?.sectionLinkHref;
    expect(href).toBeDefined();
    expect(redirectsToLogin(href as string)).toBe(false);
  });

  // The 2026-08-05 KYC flag was for advertising apps that were not downloadable.
  // iOS shipped 2026-08-28 and Android 2026-11-22, so both are advertised again,
  // each pinned to its real listing rather than a placeholder href.
  it('advertises both app-store listings at their real URLs', () => {
    const ios = footer.productLinks.find((l) => l.label === 'iOS App');
    expect(ios?.href).toBe('https://apps.apple.com/app/libertasian/id6788971669');

    const android = footer.productLinks.find((l) => l.label === 'Android App');
    expect(android?.href).toBe('https://play.google.com/store/apps/details?id=com.libertasian.app');
  });

  it('points "About" at the About page, not the blog', () => {
    const about = (footer.companyLinks ?? []).find((l) => l.label === 'About');
    expect(about?.href).toBe('/about');
  });

  it('lists Facebook after About in the company column', () => {
    expect(footer.companyLinks).toEqual([
      { label: 'Blog', href: '/blog' },
      { label: 'Pricing', href: '/pricing' },
      { label: 'About', href: '/about' },
      { label: 'Facebook', href: 'https://www.facebook.com/libertasian' },
    ]);
  });

  it('exposes Contact and Refund Policy in the legal column', () => {
    const hrefs = footer.legalLinks.map((l) => l.href);
    expect(hrefs).toContain('/contact');
    expect(hrefs).toContain('/refund-policy');
  });

  it('shows the contact email from the single source of truth', () => {
    expect(footer.contactEmail).toBe(businessInfo.email);
  });
});

/**
 * The disclosures above are only worth anything if a page actually renders
 * them. The footer is an async server component and the pricing block is a
 * client component fed by the /plans API, so neither renders cheaply under
 * RTL — instead these assert the wiring: that each page pulls the value from
 * `businessInfo` rather than hardcoding it, and that the block still exists.
 *
 * This catches the realistic regression, which is not a typo in the const —
 * it is someone deleting the footer address block during a redesign and
 * leaving the const untouched, so every unit test still passes.
 *
 * The rendered-HTML check is the curl pass over a served production build,
 * recorded on the PR.
 */
const SRC = join(__dirname, '..', '..', '..');
const read = (rel: string) => readFileSync(join(SRC, rel), 'utf8');

describe('public pages — disclosures are wired to the source of truth', () => {
  const footer = read('components/layout/public-footer.tsx');
  const pricing = read('app/(public)/pricing/pricing-page-client.tsx');
  const terms = read('app/(public)/terms/page.tsx');
  const refunds = read('app/(public)/refund-policy/page.tsx');

  it('renders the registered address in the footer, not only on /contact', () => {
    expect(footer).toContain('businessInfo.address.street');
    expect(footer).toContain('businessInfo.address.city');
    expect(footer).toContain('businessInfo.address.postalCode');
    expect(footer).toContain('businessInfo.address.country');
  });

  it('renders the phone in the footer behind a tel: href', () => {
    expect(footer).toContain('tel:${businessInfo.phone}');
    // Display the grouped form, link the unspaced one. Never the reverse.
    expect(footer).toContain('businessInfo.phoneDisplay');
  });

  it('says how plans are bought in the footer, /pricing, /terms and /refund-policy', () => {
    for (const src of [footer, pricing, terms, refunds]) {
      expect(src).toContain('businessInfo.billing.stores');
    }
    for (const src of [footer, pricing, terms, refunds]) {
      expect(src).not.toMatch(/merchantOfRecord|Paddle/);
    }
  });

  it('tells store subscribers where to cancel, not Settings → Billing', () => {
    for (const src of [pricing, terms]) {
      expect(src).toContain('businessInfo.billing.cancelIos');
      expect(src).toContain('businessInfo.billing.cancelAndroid');
    }
    expect(pricing).not.toMatch(/cancel at any time from\s+Settings → Billing/i);
  });

  it('embeds no remote image host in the payment-method markup', () => {
    // CSP img-src is 'self' data: blob:. A logo from a card-network CDN is a
    // broken image on the live site.
    for (const src of [footer, pricing]) {
      expect(src).not.toMatch(/<img[^>]+src=["'{]?https?:/i);
    }
  });

  it('carries a Service delivery section on /terms and /refund-policy', () => {
    expect(terms).toContain('Service Delivery');
    expect(refunds).toContain('Service delivery');
    for (const src of [terms, refunds]) {
      expect(src).toContain('businessInfo.fulfillment.accessGrantedAt');
      expect(src).toContain('businessInfo.fulfillment.channels');
    }
  });

  it('states currency, renewal and where to cancel on /pricing', () => {
    expect(pricing).toContain('Philippine Pesos (PHP)');
    expect(pricing).toMatch(/renews\s+automatically until cancelled/);
    expect(pricing).toMatch(/prepaid pass/);
    expect(pricing).toContain('businessInfo.billing.cancelIos');
  });

  it('does not assert a VAT registration the BIR 2303 does not show', () => {
    // LIBERTASIAN INC. is registered under quarterly percentage tax (2551Q),
    // not VAT. The summary line says "applicable Philippine taxes"; a flat
    // "VAT-inclusive" claim here would be a false tax representation.
    expect(pricing).toContain('inclusive of applicable Philippine taxes');
    expect(pricing).not.toMatch(/prices are VAT-inclusive/i);
  });
});

describe('homepage stats — substantiation', () => {
  const items = DEFAULT_HOMEPAGE_CONTENT.stats?.items ?? [];
  const labels = items.map((s) => s.label);

  it('states the decision count we hold, not a 90,000 target', () => {
    // Prod held 47,507 published decisions on 2026-12-20. "90,000+ cases
    // targeted" read as a claim about the library, so it was replaced.
    const text = JSON.stringify(DEFAULT_HOMEPAGE_CONTENT);
    expect(text).not.toContain('90,000');
    expect(items.map((s) => s.value)).toContain('47,000+');
  });

  it('no longer claims a law-school count', () => {
    // There is no schools/universities table, and prod holds 25 users across
    // 21 orgs and 3 email domains. Nothing substantiated "100+ Law schools".
    expect(labels).not.toContain('Law schools');
  });

  it('no longer claims an app-store rating', () => {
    // A third-party rating for a listing that does not exist: App Store search
    // and a bundleId lookup for com.libertasian.app both return 0 results, and
    // Play returns 404.
    expect(labels).not.toContain('App store');
    expect(items.map((s) => s.value)).not.toContain('4.9★');
  });

  it('states the replacement figures at or below the measured counts', () => {
    // Measured on prod 2026-08-05: 97 bar sittings, 68,849 sections indexed.
    // A claim may under-state what we can show; it may never over-state it.
    expect(items).toContainEqual({ value: '97', label: 'Bar sittings, 2006–2022' });
    expect(items).toContainEqual({ value: '68,000+', label: 'Sections indexed' });
  });

  it('keeps the strip at four tiles', () => {
    expect(items).toHaveLength(4);
  });
});
