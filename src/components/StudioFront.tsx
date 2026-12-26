"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useLang } from "@/lib/i18n";
import { LineReveal, Reveal } from "./Reveal";
import StudioTalk from "./StudioTalk";
import { useStudioScene } from "./useStudioScene";
import type { StudioFrontScene } from "./studio-front-scene";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

/** The new studio in 3D: look around the shopfront, step inside and talk about a project. */
export default function StudioFront() {
  const { t } = useLang();
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const talk = useRef<HTMLDivElement>(null);
  const enter = useRef<HTMLButtonElement>(null);
  const scene = useRef<StudioFrontScene | null>(null);
  const visited = useRef(false);
  const [inside, setInside] = useState(false);
  const failed = useStudioScene(host, talk, {
    onDoor: () => setInside(true),
    onReady: (next) => {
      scene.current = next;
      if (visited.current) next?.setInside(true);
    },
  });

  useEffect(() => {
    if (inside === visited.current) return;
    visited.current = inside;
    scene.current?.setInside(inside);
    if (inside) stage.current?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    else enter.current?.focus({ preventScroll: true });
  }, [inside]);

  return (
    <section id="studio" className="studio-front" aria-label={`${t.visit.l1} ${t.visit.l2}`} data-inside={inside}
      onKeyDown={(e) => { if (inside && e.key === "Escape") setInside(false); }}>
      <div className="mx-auto flex max-w-[1700px] flex-wrap items-end justify-between gap-x-16 gap-y-8 px-6 pb-12 md:px-12 md:pb-16">
        <div>
          <Reveal y={0}>
            <p className="mb-6 flex items-center gap-4 text-xs uppercase tracking-[0.4em] text-bone/50">
              <span className="h-px w-12 bg-accent" />
              {t.visit.eyebrow}
            </p>
          </Reveal>
          <LineReveal as="h2"
            className="font-display text-[clamp(2.6rem,7vw,7rem)] font-black uppercase leading-[0.92] tracking-[-0.02em]"
            lines={[<span key="0">{t.visit.l1}</span>, <span key="1">{t.visit.l2}<span className="text-accent">.</span></span>]} />
        </div>
        <Reveal delay={0.2}>
          <p className="max-w-[36ch] text-lg leading-relaxed text-bone/60">{t.visit.intro}</p>
        </Reveal>
      </div>

      <div ref={stage} className="studio-front__stage">
        <div className="studio-front__view">
          <Image className="studio-front__still" data-failed={failed} src={`${basePath}/images/studio-front.webp`} alt="" fill sizes="100vw" />
          <div ref={host} className="studio-front__scene" role="img" aria-label={inside ? t.visit.altInside : t.visit.altOutside} />
          <p className="studio-front__caption">
            <span>{t.visit.soon}</span>
            {!failed && <span aria-hidden="true">{t.visit.drag} ↔</span>}
          </p>
          <button ref={enter} type="button" className="studio-front__enter" hidden={inside} onClick={() => setInside(true)}>
            {t.visit.enter}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </button>
          <button type="button" className="studio-front__leave" hidden={!inside} onClick={() => setInside(false)}>
            <span aria-hidden="true">←</span> {t.visit.leave}
          </button>
        </div>
        <StudioTalk ref={talk} open={inside} />
      </div>
    </section>
  );
}
