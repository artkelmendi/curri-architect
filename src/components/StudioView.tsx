"use client";

import Image from "next/image";
import { useRef } from "react";
import { useLang } from "@/lib/i18n";
import { useStudioScene } from "./useStudioScene";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

/** One view of the studio to turn with a finger. The picture shows at once, and stays if the 3D cannot load. */
export default function StudioView() {
  const { t } = useLang();
  const host = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const failed = useStudioScene(host, panel, { onReady: () => {} });

  return (
    <div className="studio-journey__view">
      <Image src={`${basePath}/images/studio-front.webp`} alt="" fill sizes="100vw" />
      <div ref={host} className="studio-front__scene" role="img" aria-label={t.visit.altOutside} />
      {!failed && <p aria-hidden="true">{t.visit.drag} ↔</p>}
    </div>
  );
}
