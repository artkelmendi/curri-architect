"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { useLang } from "@/lib/i18n";
import StudioTalk from "./StudioTalk";
import StudioView from "./StudioView";
import { useStudioScene } from "./useStudioScene";
import type { StudioFrontScene } from "./studio-front-scene";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

/** The Contact page as one scroll: from the street, through the door, to the armchair where the conversation starts. Touch screens get a plain page. */
export default function StudioJourney() {
  const { t } = useLang();
  const section = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const street = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const scene = useRef<StudioFrontScene | null>(null);
  const follow = useRef(() => {});

  const failed = useStudioScene(host, panel, {
    journey: true,
    onReady: (next) => {
      scene.current = next;
      if (!next) return;
      follow.current();
      document.fonts.ready.then(() => scene.current?.setWords(t.visit.deskWords, t.visit.wallWords));
    },
  });

  useEffect(() => {
    scene.current?.setWords(t.visit.deskWords, t.visit.wallWords);
  }, [t]);

  /* The page scroll is the only control: it moves the camera, and fades the title away on the way in. */
  useEffect(() => {
    /* Measured once per layout. iPhones report wrong positions for pinned elements while a swipe glides, which shook the camera. */
    let start = 0;
    let travel = 1;
    const measure = () => {
      if (!section.current || !host.current) return;
      const stage = host.current.parentElement!;
      let top = 0;
      for (let node: HTMLElement | null = section.current; node; node = node.offsetParent as HTMLElement | null) top += node.offsetTop;
      start = top - parseFloat(getComputedStyle(stage).top);
      travel = Math.max(1, section.current.offsetHeight - stage.offsetHeight);
      follow.current();
    };
    follow.current = () => {
      if (!section.current || !host.current || !title.current || !street.current) return;
      const progress = (window.scrollY - start) / travel;
      scene.current?.setProgress(progress);
      street.current.style.opacity = String(Math.max(0, 1 - progress / 0.045));
      const away = Math.min(1, Math.max(0, progress / 0.24));
      title.current.style.transform = `scale(${1 + away * 0.12})`;
      title.current.style.opacity = String(1 - Math.max(0, away - 0.6) / 0.4);
    };
    const onScroll = () => follow.current();
    const sizes = new ResizeObserver(measure);
    if (section.current) sizes.observe(section.current);
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      sizes.disconnect();
    };
  }, []);

  return (
    <section ref={section} className="studio-journey" data-failed={failed} aria-labelledby="contact-title">
      <div className="studio-journey__stage">
        <h1 id="contact-title" ref={title} className="studio-journey__title">
          <span>{t.contactPage.titleL1}</span> <span className="text-outline">{t.contactPage.titleL2}<i className="no-stroke">.</i></span>
        </h1>
        {failed && <Image src={`${basePath}/images/studio-front.webp`} alt="" fill sizes="100vw" />}
        <div ref={host} className="studio-front__scene" role="img" aria-label={`${t.visit.altOutside}. ${t.visit.altInside}`} />
      </div>
      <div className="studio-journey__copy">
        <div ref={street} className="studio-journey__street">
          <div>
            <p className="studio-journey__intro">{t.contactPage.intro}</p>
            <p className="studio-journey__soon">{t.visit.soon}</p>
          </div>
          <div className="studio-journey__ways">
            <p aria-hidden="true">{t.visit.scroll} <span>↓</span></p>
            <a href="#talk">{t.visit.skip}</a>
          </div>
        </div>
        <div id="talk" className="studio-journey__talk">
          <StudioTalk ref={panel} open />
        </div>
      </div>
      {/* Phones and tablets: one view to turn by hand, instead of the scroll. */}
      <StudioView />
    </section>
  );
}
