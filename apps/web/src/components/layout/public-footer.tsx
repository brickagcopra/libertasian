import Image from 'next/image';
import Link from 'next/link';

import birBadge from '@/assets/bir-registration-seal-badge.webp';
import {
  businessInfo,
  getHomepageContent,
} from '@/features/homepage/server/homepage-content';

import { APP_STORE_URL, AppStoreQr, PLAY_STORE_URL, PlayStoreQr } from './app-store-qr';

export async function PublicFooter() {
  const content = await getHomepageContent();
  const tagline = content.footer.tagline ?? content.footer.brandDescription;
  const companyLinks = content.footer.companyLinks ?? [];

  return (
    <>
      <div
        className="border-t px-6 py-4"
        style={{ background: 'var(--warm-cream-2)', borderColor: 'var(--warm-line)' }}
      >
        <p
          className="mx-auto max-w-4xl text-center text-xs leading-relaxed"
          style={{ color: 'var(--warm-ink-faint)' }}
        >
          {content.disclaimer}
        </p>
      </div>

      <footer
        className="px-6 pb-10 pt-16 sm:px-10"
        style={{ background: 'var(--warm-ink)', color: 'var(--warm-cream)' }}
      >
        <div className="mx-auto grid max-w-[1320px] gap-10 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
          <div>
            <div className="mb-4 flex items-center gap-2.5">
              <span
                className="flex h-9 w-9 items-center justify-center rounded-[10px] text-[22px] font-medium leading-none"
                style={{
                  background: 'var(--warm-accent)',
                  color: 'var(--warm-surface)',
                  fontFamily: 'var(--font-display)',
                }}
              >
                L
              </span>
              <span
                className="text-[28px] font-medium tracking-[-0.6px]"
                style={{ fontFamily: 'var(--font-display)', color: 'var(--warm-cream-3)' }}
              >
                libertasian
              </span>
            </div>
            <p
              className="max-w-xs text-sm leading-relaxed opacity-70"
              style={{ color: 'var(--warm-cream)' }}
            >
              {tagline}
            </p>
            {/*
              Registered address and phone belong on every public page, not only
              on /contact. A gateway KYC reviewer checks the footer first, and an
              operator who publishes no reachable address anywhere in the chrome
              reads as an unverifiable business.
            */}
            <address className="mt-4 text-sm not-italic leading-relaxed opacity-70" style={{ color: 'var(--warm-cream)' }}>
              <span className="block">{businessInfo.legalName}</span>
              <span className="block">{businessInfo.address.street}</span>
              <span className="block">
                {businessInfo.address.city}, {businessInfo.address.province}{' '}
                {businessInfo.address.postalCode}, {businessInfo.address.country}
              </span>
              <a
                href={`tel:${businessInfo.phone}`}
                className="mt-2 block transition-opacity hover:opacity-100"
                style={{ color: 'var(--warm-cream)' }}
              >
                {businessInfo.phoneDisplay}
              </a>
              <a
                href={`mailto:${content.footer.contactEmail}`}
                className="block transition-opacity hover:opacity-100"
                style={{ color: 'var(--warm-cream)' }}
              >
                {content.footer.contactEmail}
              </a>
            </address>

            {/*
              BIR Registration Seal Badge (RMC 38-2026), shown in place of the
              full certificate, which carries the TIN. It must stay unaltered,
              readable and scannable: no recolor, crop, opacity or resizing
              below what a phone camera can read.
            */}
            <a
              href={businessInfo.birVerifyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 block max-w-[360px]"
            >
              <Image
                src={birBadge}
                width={1080}
                height={355}
                unoptimized
                alt={`BIR Registration Seal Badge of ${businessInfo.legalName}. Opens the BIR verification page.`}
                className="h-auto w-full"
              />
            </a>

            {/*
              Scan-to-install for the iOS (live 2026-08-28) and Android (live
              2026-11-22) listings. Each
              panel is white with its own padding because the code carries a
              quiet zone that the dark footer would otherwise swallow; see
              app-store-qr.tsx for why it is not recolored to the footer theme.
            */}
            <div className="mt-6">
              <p
                className="mb-2 text-[11px] uppercase tracking-[1px] opacity-50"
                style={{ fontFamily: 'var(--font-mono)', color: 'var(--warm-cream)' }}
              >
                Get the app
              </p>
              <div className="flex flex-wrap gap-4">
                {[
                  {
                    href: APP_STORE_URL,
                    label: 'Get the LIBERTASIAN iOS app on the App Store',
                    caption: 'App Store',
                    qr: <AppStoreQr />,
                  },
                  {
                    href: PLAY_STORE_URL,
                    label: 'Get the LIBERTASIAN Android app on Google Play',
                    caption: 'Google Play',
                    qr: <PlayStoreQr />,
                  },
                ].map((store) => (
                  <div key={store.href} className="flex flex-col items-center">
                    <a
                      href={store.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={store.label}
                      title={store.label}
                      className="inline-block rounded-xl bg-white p-2.5 transition-opacity hover:opacity-90"
                    >
                      {store.qr}
                    </a>
                    <span
                      className="mt-1.5 text-[11px] opacity-70"
                      style={{ color: 'var(--warm-cream)' }}
                    >
                      {store.caption}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <FooterColumn heading="Product" items={content.footer.productLinks} />
          <FooterColumn heading="Company" items={companyLinks} />
          <FooterColumn heading="Legal" items={content.footer.legalLinks} />
        </div>

        {/*
          How plans are bought, in text. See businessInfo.billing for why there
          are no payment logos.
        */}
        <div
          className="mx-auto mt-10 max-w-[1320px] border-t pt-6 text-xs opacity-70"
          style={{ borderColor: 'rgba(246,241,232,0.15)', color: 'var(--warm-cream)' }}
        >
          <p>
            Buy a prepaid pass on this website with{' '}
            {businessInfo.billing.webPasses.methods.join(' or ')} (processed by{' '}
            {businessInfo.billing.webPasses.processor}), or subscribe in the LIBERTASIAN app
            through {businessInfo.billing.stores.join(' or ')}. On Google Play in the Philippines you
            can pay with {businessInfo.billing.googlePlayMethods.join(', ')}.{' '}
            {businessInfo.billing.invoicedPlans.join(' and ')} plans are invoiced directly.
          </p>
          <p className="mt-1.5 opacity-70">
            Digital subscription — access is granted{' '}
            {businessInfo.fulfillment.accessGrantedAt}. Nothing is shipped. All amounts in
            Philippine Pesos (PHP).
          </p>
        </div>

        <div
          className="mx-auto mt-6 flex max-w-[1320px] flex-col gap-2 border-t pt-6 text-xs opacity-60 sm:flex-row sm:justify-between"
          style={{ borderColor: 'rgba(246,241,232,0.15)', color: 'var(--warm-cream)' }}
        >
          <span>
            &copy; {new Date().getFullYear()} {businessInfo.legalName} &middot;{' '}
            {businessInfo.address.city}, {businessInfo.address.country}
          </span>
          <span>Made with respect for your time, in the Philippines.</span>
        </div>
      </footer>
    </>
  );
}

function FooterColumn({
  heading,
  items,
}: {
  heading: string;
  items: Array<{ label: string; href: string }>;
}) {
  if (items.length === 0) return null;
  return (
    <div>
      <p
        className="mb-4 text-[11px] uppercase tracking-[1px] opacity-50"
        style={{ fontFamily: 'var(--font-mono)', color: 'var(--warm-cream)' }}
      >
        {heading}
      </p>
      <ul className="flex flex-col gap-2.5">
        {items.map((link) => {
          // Footer links were all internal until the App Store listing landed.
          // Absolute URLs leave the site, so they get a new tab and the
          // rel that denies the opened page a handle on window.opener.
          const isExternal = link.href.startsWith('http');
          const linkClassName = 'text-sm opacity-85 transition-opacity hover:opacity-100';
          const linkStyle = { color: 'var(--warm-cream)' };

          return (
            <li key={`${heading}-${link.href}-${link.label}`}>
              {isExternal ? (
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClassName}
                  style={linkStyle}
                >
                  {link.label}
                </a>
              ) : (
                <Link href={link.href} className={linkClassName} style={linkStyle}>
                  {link.label}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
