"use client";

import Link from "next/link";
import { LogoFull } from "./LogoMark";
import { useLang } from "@/lib/i18n";
import { studio } from "@/data/studio";
import DevartLine from "./DevartLine";

const SOCIALS = [
  {
    label: "Instagram",
    href: studio.instagramUrl,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.2" cy="6.8" r="0.8" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    label: "LinkedIn",
    href: studio.linkedinUrl,
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5" aria-hidden="true">
        <path d="M4.98 3.5C4.98 4.88 3.87 6 2.5 6S0 4.88 0 3.5 1.12 1 2.5 1s2.48 1.12 2.48 2.5zM.25 8.25h4.5V23H.25V8.25zM8.5 8.25h4.31v2.02h.06c.6-1.14 2.07-2.34 4.26-2.34 4.55 0 5.39 3 5.39 6.89V23h-4.5v-7.1c0-1.7-.03-3.88-2.36-3.88-2.37 0-2.73 1.85-2.73 3.76V23H8.5V8.25z" />
      </svg>
    ),
  },
  {
    label: "Facebook",
    href: studio.facebookUrl,
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5" aria-hidden="true">
        <path d="M13.5 22v-8.5h2.9l.45-3.4H13.5V8c0-1 .28-1.65 1.68-1.65H17V3.3A24 24 0 0 0 14.4 3.2c-2.6 0-4.35 1.58-4.35 4.48v2.42H7.1v3.4h2.95V22z" />
      </svg>
    ),
  },
];

export default function Footer() {
  const { t } = useLang();
  return (
    <footer id="studio-footer" className="studio-footer relative z-10 border-t border-line">
      {/* Info grid */}
      <div>
        <div className="footer-info mx-auto grid max-w-[1700px] gap-12 px-6 py-16 md:grid-cols-4 md:px-12">
          <div className="footer-brand">
            <LogoFull className="h-40 w-auto text-bone" />
            <p className="mt-6 max-w-[28ch] text-sm leading-relaxed text-bone/55">
              {t.footer.blurb}
            </p>
          </div>
          <div className="footer-menu">
            <h3 className="mb-5 text-[11px] uppercase tracking-[0.35em] text-bone/40">
              {t.footer.menuTitle}
            </h3>
            <ul className="space-y-3">
              {[
                { href: "/", label: t.nav.home },
                { href: "/projects", label: t.nav.projects },
                { href: "/contact", label: t.nav.contact },
              ].map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="text-sm text-bone/70 transition-colors duration-200 hover:text-accent"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="footer-contact">
            <h3 className="mb-5 text-[11px] uppercase tracking-[0.35em] text-bone/40">
              {t.footer.contactTitle}
            </h3>
            <ul className="space-y-3 text-sm text-bone/70">
              <li>
                <a
                  href={`mailto:${studio.email}`}
                  className="transition-colors duration-200 hover:text-accent"
                >
                  {studio.email}
                </a>
              </li>
              <li>
                <a
                  href={studio.phoneHref}
                  className="transition-colors duration-200 hover:text-accent"
                >
                  {studio.phone}
                </a>
              </li>
              <li><a href={studio.mapsUrl} target="_blank" rel="noopener noreferrer" className="text-bone/65 hover:text-accent">{t.footer.city} ↗</a></li>
            </ul>
          </div>
          <div className="footer-follow">
            <h3 className="mb-5 text-[11px] uppercase tracking-[0.35em] text-bone/40">
              {t.footer.followTitle}
            </h3>
            <div className="flex gap-4">
              {SOCIALS.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-line text-bone/60 transition-colors duration-300 hover:border-accent hover:text-accent"
                >
                  {s.icon}
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-line">
        <div className="footer-bottom mx-auto flex max-w-[1700px] flex-col items-center justify-between gap-2 px-6 py-6 text-[11px] uppercase tracking-[0.3em] text-bone/35 md:flex-row md:px-12">
          <span>{t.footer.rights}</span>
          <span>{t.footer.tagline}</span>
        </div>
        <div className="mx-auto max-w-[1700px] px-6 pb-7 text-center text-[13px] text-bone md:px-12 md:text-left"><DevartLine heart="var(--color-accent)" dot="#6c9ff7" /></div>
      </div>
    </footer>
  );
}
